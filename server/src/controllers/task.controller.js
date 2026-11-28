import Task from '../models/Task.js';
import Proposal from '../models/Proposal.js';
import User from '../models/User.js';
import { ApiError, asyncHandler, escapeRegex, toInt, CATEGORIES, normalizeList } from '../utils/helpers.js';
import { isParticipant } from '../utils/access.js';
import { withTx } from '../utils/tx.js';
import { fundTask as fundTaskEscrow, refundToClient } from '../utils/escrow.js';

const SORTS = {
  newest: { createdAt: -1 },
  budget_high: { budget: -1 },
  budget_low: { budget: 1 },
  deadline: { deadline: 1 },
};

// Public marketplace: only funded, open, non-expired tasks.
export const listTasks = asyncHandler(async (req, res) => {
  const { q, category, minBudget, maxBudget, sort = 'newest' } = req.query;
  const page = toInt(req.query.page, 1, 1, 10000);
  const limit = toInt(req.query.limit, 12, 1, 50);

  const filter = { status: 'OPEN_FUNDED', deadline: { $gt: new Date() } };
  if (CATEGORIES.includes(category)) filter.category = category;
  if (q) {
    const re = new RegExp(escapeRegex(String(q).slice(0, 80)), 'i');
    filter.$or = [{ title: re }, { description: re }, { skills: re }];
  }
  const min = parseInt(minBudget, 10);
  const max = parseInt(maxBudget, 10);
  if (!Number.isNaN(min) || !Number.isNaN(max)) {
    filter.budget = {};
    if (!Number.isNaN(min)) filter.budget.$gte = min;
    if (!Number.isNaN(max)) filter.budget.$lte = max;
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(SORTS[sort] || SORTS.newest).skip((page - 1) * limit).limit(limit).populate('client', 'name rating'),
    Task.countDocuments(filter),
  ]);
  res.json({ tasks, total, page, pages: Math.ceil(total / limit) });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate('client', 'name rating').populate('freelancer', 'name rating');
  if (!task) throw new ApiError(404, 'Task not found');
  const participant = isParticipant(req.user, task);
  if (task.status !== 'OPEN_FUNDED' && !participant) throw new ApiError(403, 'This task is not public');

  let myProposal = null;
  let proposalCount = 0;
  if (req.user) myProposal = await Proposal.findOne({ task: task._id, freelancer: req.user._id });
  if (task.status === 'OPEN_FUNDED') proposalCount = await Proposal.countDocuments({ task: task._id, status: 'PENDING' });
  res.json({ task, myProposal, proposalCount });
});

export const myClientTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ client: req.user._id }).sort({ updatedAt: -1 }).populate('freelancer', 'name');
  res.json({ tasks });
});

export const myFreelancerTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ freelancer: req.user._id }).sort({ updatedAt: -1 }).populate('client', 'name');
  res.json({ tasks });
});

export const createTask = asyncHandler(async (req, res) => {
  const { title, description, category, budget, deadline, deliverableFormat, skills } = req.body;
  if (!deadline || new Date(deadline) <= new Date()) throw new ApiError(400, 'Deadline must be in the future');
  const task = await Task.create({
    title, description, category, deadline, deliverableFormat,
    budget: Math.round(Number(budget)),
    skills: normalizeList(skills),
    client: req.user._id,
  });
  res.status(201).json({ task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, client: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found');
  if (task.status !== 'DRAFT') throw new ApiError(409, 'Only draft tasks can be edited');
  for (const k of ['title', 'description', 'category', 'deadline', 'deliverableFormat']) {
    if (req.body[k] !== undefined) task[k] = req.body[k];
  }
  if (req.body.budget !== undefined) task.budget = Math.round(Number(req.body.budget));
  if (req.body.skills !== undefined) task.skills = normalizeList(req.body.skills);
  await task.save();
  res.json({ task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, client: req.user._id, status: 'DRAFT' });
  if (!task) throw new ApiError(404, 'Draft task not found');
  res.json({ message: 'Draft deleted' });
});

// Lock the client's wallet funds in escrow -> OPEN_FUNDED
export const fundTask = asyncHandler(async (req, res) => {
  const task = await withTx((session) => fundTaskEscrow(req.params.id, req.user._id, session));
  const wallet = await User.findById(req.user._id).select('walletBalance');
  res.json({ task, walletBalance: wallet.walletBalance });
});

// Cancel before work starts -> full refund
export const cancelTask = asyncHandler(async (req, res) => {
  const task = await withTx(async (session) => {
    const t = await Task.findOne({ _id: req.params.id, client: req.user._id }).session(session);
    if (!t) throw new ApiError(404, 'Task not found');
    if (!['DRAFT', 'OPEN_FUNDED'].includes(t.status)) throw new ApiError(409, 'Work has started. Use the workspace or raise a dispute.');
    if (t.status === 'OPEN_FUNDED') await refundToClient(t, session, 'Task cancelled by client');
    t.status = 'CANCELLED';
    await t.save({ session });
    await Proposal.updateMany({ task: t._id, status: 'PENDING' }, { status: 'REJECTED' }, { session });
    return t;
  });
  res.json({ task });
});

// Each party rates the other once, after completion.
export const rateTask = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be 1-5');
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  if (task.status !== 'COMPLETED') throw new ApiError(409, 'You can rate after the task is completed');

  const isClient = task.client.equals(req.user._id);
  const isFreelancer = task.freelancer?.equals(req.user._id);
  if (!isClient && !isFreelancer) throw new ApiError(403, 'Not your task');
  const field = isClient ? 'ratingForFreelancer' : 'ratingForClient';
  if (task[field]?.rating) throw new ApiError(409, 'You already rated this task');

  task[field] = { rating, comment: req.body.comment };
  await task.save();

  const target = await User.findById(isClient ? task.freelancer : task.client);
  const { avg, count } = target.rating;
  target.rating = { avg: Math.round(((avg * count + rating) / (count + 1)) * 10) / 10, count: count + 1 };
  await target.save();
  res.json({ task });
});
