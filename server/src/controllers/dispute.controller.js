import Dispute from '../models/Dispute.js';
import Task from '../models/Task.js';
import Message from '../models/Message.js';
import Submission from '../models/Submission.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import { withTx } from '../utils/tx.js';
import { releaseToFreelancer, refundToClient } from '../utils/escrow.js';
import { createMessage } from '../utils/chat.js';

// Client or assigned freelancer freezes the escrow.
export const raiseDispute = asyncHandler(async (req, res) => {
  const dispute = await withTx(async (session) => {
    const task = await Task.findById(req.params.id).session(session);
    if (!task) throw new ApiError(404, 'Task not found');
    const isClient = task.client.equals(req.user._id);
    if (!isClient && !task.freelancer?.equals(req.user._id)) throw new ApiError(403, 'Only the client or freelancer can raise a dispute');
    if (!['IN_PROGRESS', 'UNDER_REVIEW'].includes(task.status)) throw new ApiError(409, 'A dispute can only be raised while work is in progress or under review');

    task.statusBeforeDispute = task.status;
    task.status = 'DISPUTED';
    task.escrowStatus = 'FROZEN';
    await task.save({ session });
    const [d] = await Dispute.create([{ task: task._id, raisedBy: req.user._id, reason: req.body.reason }], { session });
    return d;
  });
  await createMessage({ taskId: dispute.task, system: true, text: 'A dispute was raised. Escrow is frozen until an admin reviews the case.' });
  res.status(201).json({ dispute });
});

export const listDisputes = asyncHandler(async (req, res) => {
  const filter = ['OPEN', 'RESOLVED'].includes(req.query.status) ? { status: req.query.status } : {};
  const disputes = await Dispute.find(filter)
    .sort({ createdAt: -1 })
    .populate('raisedBy', 'name')
    .populate({ path: 'task', select: 'title budget escrowAmount category client freelancer', populate: [{ path: 'client', select: 'name' }, { path: 'freelancer', select: 'name' }] });
  res.json({ disputes });
});

export const getDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id).populate('raisedBy', 'name').populate('resolvedBy', 'name');
  if (!dispute) throw new ApiError(404, 'Dispute not found');
  const [task, messages, submissions] = await Promise.all([
    Task.findById(dispute.task).populate('client', 'name email rating').populate('freelancer', 'name email rating'),
    Message.find({ task: dispute.task }).sort({ createdAt: 1 }).populate('sender', 'name'),
    Submission.find({ task: dispute.task }).sort({ version: 1 }),
  ]);
  res.json({ dispute, task, messages, submissions });
});

// ruling: CLIENT -> refund client; FREELANCER -> pay freelancer (minus platform fee)
export const resolveDispute = asyncHandler(async (req, res) => {
  const { ruling, adminNotes } = req.body;
  if (!['CLIENT', 'FREELANCER'].includes(ruling)) throw new ApiError(400, 'Ruling must be CLIENT or FREELANCER');
  if (!adminNotes || adminNotes.trim().length < 5) throw new ApiError(400, 'Add a short explanation of the ruling');

  const { dispute, task } = await withTx(async (session) => {
    const d = await Dispute.findOne({ _id: req.params.id, status: 'OPEN' }).session(session);
    if (!d) throw new ApiError(409, 'Dispute not found or already resolved');
    const t = await Task.findById(d.task).session(session);

    if (ruling === 'FREELANCER') {
      await releaseToFreelancer(t, session, 'Dispute resolved in freelancer favor');
      t.status = 'COMPLETED';
      t.completedAt = new Date();
    } else {
      await refundToClient(t, session, 'Dispute resolved in client favor');
      t.status = 'REFUNDED';
    }
    await t.save({ session });
    Object.assign(d, { status: 'RESOLVED', ruling, adminNotes, resolvedBy: req.user._id, resolvedAt: new Date() });
    await d.save({ session });
    return { dispute: d, task: t };
  });
  await createMessage({
    taskId: task._id,
    system: true,
    text: `Dispute resolved in favor of the ${ruling === 'CLIENT' ? 'client (refund issued)' : 'freelancer (payment released)'}. Admin note: ${adminNotes}`,
  });
  res.json({ dispute, task });
});
