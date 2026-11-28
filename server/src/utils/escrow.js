import User from '../models/User.js';
import Task from '../models/Task.js';
import EscrowTransaction from '../models/EscrowTransaction.js';
import { ApiError } from './helpers.js';

export const feeRate = () => Number(process.env.PLATFORM_FEE_PERCENT || 10) / 100;

/** Client wallet -> escrow. Task must be DRAFT and owned by `userId`. */
export async function fundTask(taskId, userId, session) {
  const task = await Task.findOne({ _id: taskId, client: userId }).session(session);
  if (!task) throw new ApiError(404, 'Task not found');
  if (task.status !== 'DRAFT') throw new ApiError(409, 'Task is already funded or closed');

  const debited = await User.findOneAndUpdate(
    { _id: userId, walletBalance: { $gte: task.budget } },
    { $inc: { walletBalance: -task.budget } },
    { new: true, session }
  );
  if (!debited) throw new ApiError(402, 'Insufficient wallet balance. Add funds first.');

  await EscrowTransaction.create(
    [{ task: task._id, type: 'ESCROW_FUND', amount: task.budget, payer: userId, note: 'Funds locked in escrow' }],
    { session }
  );
  task.escrowAmount = task.budget;
  task.escrowStatus = 'HELD';
  task.status = 'OPEN_FUNDED';
  await task.save({ session });
  return task;
}

/** Escrow -> freelancer wallet minus platform fee. Mutates (does not save) the task escrow fields. */
export async function releaseToFreelancer(task, session, note = 'Task approved') {
  if (task.escrowStatus !== 'HELD' && task.escrowStatus !== 'FROZEN') throw new ApiError(409, 'No escrow to release');
  const fee = Math.round(task.escrowAmount * feeRate());
  const payout = task.escrowAmount - fee;
  await User.updateOne({ _id: task.freelancer }, { $inc: { walletBalance: payout } }, { session });
  await EscrowTransaction.create(
    [
      { task: task._id, type: 'ESCROW_RELEASE', amount: payout, payer: task.client, payee: task.freelancer, note },
      { task: task._id, type: 'PLATFORM_FEE', amount: fee, payer: task.client, note: `${Math.round(feeRate() * 100)}% platform fee` },
    ],
    { session }
  );
  task.escrowStatus = 'RELEASED';
  return { payout, fee };
}

/** Escrow -> client wallet. Mutates (does not save) the task escrow fields. */
export async function refundToClient(task, session, note = 'Escrow refunded') {
  if (task.escrowStatus !== 'HELD' && task.escrowStatus !== 'FROZEN') throw new ApiError(409, 'No escrow to refund');
  const amount = task.escrowAmount;
  await User.updateOne({ _id: task.client }, { $inc: { walletBalance: amount } }, { session });
  await EscrowTransaction.create(
    [{ task: task._id, type: 'ESCROW_REFUND', amount, payee: task.client, note }],
    { session }
  );
  task.escrowAmount = 0;
  task.escrowStatus = 'REFUNDED';
  return { amount };
}
