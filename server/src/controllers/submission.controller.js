import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import { ApiError, asyncHandler, normalizeList } from '../utils/helpers.js';
import { isParticipant } from '../utils/access.js';
import { withTx } from '../utils/tx.js';
import { releaseToFreelancer } from '../utils/escrow.js';
import { createMessage } from '../utils/chat.js';

const loadTask = async (id) => {
  const task = await Task.findById(id);
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
};

export const listSubmissions = asyncHandler(async (req, res) => {
  const task = await loadTask(req.params.id);
  if (!isParticipant(req.user, task)) throw new ApiError(403, 'Not allowed');
  const submissions = await Submission.find({ task: task._id }).sort({ version: -1 });
  res.json({ submissions });
});

// Freelancer submits links + files -> UNDER_REVIEW
export const submitWork = asyncHandler(async (req, res) => {
  const task = await loadTask(req.params.id);
  if (!task.freelancer?.equals(req.user._id)) throw new ApiError(403, 'Only the assigned freelancer can submit work');
  if (task.status !== 'IN_PROGRESS') throw new ApiError(409, 'Work can only be submitted while the task is in progress');

  const links = normalizeList(req.body.links).filter((l) => {
    try { return ['http:', 'https:'].includes(new URL(l).protocol); } catch { return false; }
  });
  const files = req.uploaded || [];
  const note = (req.body.note || '').trim();
  if (!links.length && !files.length) throw new ApiError(400, 'Add at least one file or a valid link (https://...)');

  const version = (await Submission.countDocuments({ task: task._id })) + 1;
  const submission = await Submission.create({ task: task._id, freelancer: req.user._id, version, note, links, files });
  task.status = 'UNDER_REVIEW';
  await task.save();
  await createMessage({ taskId: task._id, system: true, text: `Work submitted (v${version}). Waiting for client review.` });
  res.status(201).json({ submission, task });
});

export const requestRevision = asyncHandler(async (req, res) => {
  const notes = (req.body.notes || '').trim();
  if (notes.length < 5) throw new ApiError(400, 'Tell the freelancer what needs to change');
  const task = await loadTask(req.params.id);
  if (!task.client.equals(req.user._id)) throw new ApiError(403, 'Only the client can request a revision');
  if (task.status !== 'UNDER_REVIEW') throw new ApiError(409, 'No submission is under review');

  await Submission.findOneAndUpdate({ task: task._id, status: 'PENDING_REVIEW' }, { status: 'REVISION_REQUESTED', revisionNotes: notes }, { sort: { version: -1 } });
  task.status = 'IN_PROGRESS';
  task.revisionCount += 1;
  await task.save();
  await createMessage({ taskId: task._id, system: true, text: `Revision requested: ${notes}` });
  res.json({ task });
});

// Client approves -> escrow released (minus platform fee) -> COMPLETED
export const approveWork = asyncHandler(async (req, res) => {
  const result = await withTx(async (session) => {
    const task = await Task.findOne({ _id: req.params.id, client: req.user._id }).session(session);
    if (!task) throw new ApiError(404, 'Task not found');
    if (task.status !== 'UNDER_REVIEW') throw new ApiError(409, 'No submission is under review');

    const amounts = await releaseToFreelancer(task, session, 'Client approved the work');
    task.status = 'COMPLETED';
    task.completedAt = new Date();
    await task.save({ session });
    await Submission.findOneAndUpdate({ task: task._id, status: 'PENDING_REVIEW' }, { status: 'APPROVED' }, { sort: { version: -1 }, session });
    return { task, ...amounts };
  });
  await createMessage({ taskId: result.task._id, system: true, text: 'Work approved. Payment released to the freelancer.' });
  res.json(result);
});
