import Proposal from '../models/Proposal.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import EscrowTransaction from '../models/EscrowTransaction.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import { withTx } from '../utils/tx.js';
import { createMessage } from '../utils/chat.js';

export const createProposal = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.taskId);
  if (!task || task.status !== 'OPEN_FUNDED') throw new ApiError(409, 'This task is not accepting proposals');
  if (task.client.equals(req.user._id)) throw new ApiError(403, 'You cannot bid on your own task');

  const bidAmount = Math.round(Number(req.body.bidAmount));
  if (!bidAmount || bidAmount > task.budget) throw new ApiError(400, 'Bid must be greater than 0 and not exceed the task budget');

  const proposal = await Proposal.create({
    task: task._id,
    freelancer: req.user._id,
    coverLetter: req.body.coverLetter,
    bidAmount,
    deliveryDays: Number(req.body.deliveryDays),
  });
  res.status(201).json({ proposal });
});

export const listTaskProposals = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.taskId);
  if (!task) throw new ApiError(404, 'Task not found');
  if (!task.client.equals(req.user._id) && req.user.role !== 'admin') throw new ApiError(403, 'Only the client can view proposals');
  const proposals = await Proposal.find({ task: task._id }).sort({ createdAt: -1 }).populate('freelancer', 'name rating skills bio');
  res.json({ proposals });
});

export const myProposals = asyncHandler(async (req, res) => {
  const proposals = await Proposal.find({ freelancer: req.user._id }).sort({ createdAt: -1 }).populate({
    path: 'task',
    select: 'title budget status category deadline',
  });
  res.json({ proposals });
});

export const withdrawProposal = asyncHandler(async (req, res) => {
  const p = await Proposal.findOneAndUpdate(
    { _id: req.params.id, freelancer: req.user._id, status: 'PENDING' },
    { status: 'WITHDRAWN' },
    { new: true }
  );
  if (!p) throw new ApiError(404, 'Pending proposal not found');
  res.json({ proposal: p });
});

// Client accepts a bid -> task IN_PROGRESS. If bid < budget, the difference returns to the client wallet.
export const acceptProposal = asyncHandler(async (req, res) => {
  const task = await withTx(async (session) => {
    const proposal = await Proposal.findById(req.params.id).session(session);
    if (!proposal || proposal.status !== 'PENDING') throw new ApiError(409, 'Proposal is no longer available');
    const t = await Task.findOne({ _id: proposal.task, client: req.user._id, status: 'OPEN_FUNDED' }).session(session);
    if (!t) throw new ApiError(409, 'Task not found or already assigned');

    if (proposal.bidAmount < t.escrowAmount) {
      const diff = t.escrowAmount - proposal.bidAmount;
      await User.updateOne({ _id: t.client }, { $inc: { walletBalance: diff } }, { session });
      await EscrowTransaction.create(
        [{ task: t._id, type: 'ESCROW_REFUND', amount: diff, payee: t.client, note: 'Accepted bid below budget' }],
        { session }
      );
      t.escrowAmount = proposal.bidAmount;
    }
    t.freelancer = proposal.freelancer;
    t.acceptedProposal = proposal._id;
    t.status = 'IN_PROGRESS';
    await t.save({ session });

    proposal.status = 'ACCEPTED';
    await proposal.save({ session });
    await Proposal.updateMany({ task: t._id, _id: { $ne: proposal._id }, status: 'PENDING' }, { status: 'REJECTED' }, { session });
    return t;
  });
  await createMessage({ taskId: task._id, system: true, text: 'Proposal accepted. The workspace is open - you can start chatting and delivering work.' });
  res.json({ task });
});
