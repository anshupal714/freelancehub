import User from '../models/User.js';
import EscrowTransaction from '../models/EscrowTransaction.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import { withTx } from '../utils/tx.js';

export const getWallet = asyncHandler(async (req, res) => {
  const transactions = await EscrowTransaction.find({ $or: [{ payer: req.user._id }, { payee: req.user._id }] })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('task', 'title');
  res.json({ walletBalance: req.user.walletBalance, transactions });
});

/**
 * SIMULATED top-up for local testing. In production replace with a Stripe
 * PaymentIntent: create the intent here, confirm on the client with Stripe.js,
 * then credit the wallet inside a verified `payment_intent.succeeded` webhook.
 */
export const topUp = asyncHandler(async (req, res) => {
  if (process.env.ALLOW_SIMULATED_TOPUP !== 'true') throw new ApiError(403, 'Simulated top-ups are disabled');
  const amount = Math.round(Number(req.body.amount));
  if (!amount || amount < 500 || amount > 1000000) throw new ApiError(400, 'Amount must be between $5 and $10,000');
  const user = await withTx(async (session) => {
    const u = await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amount } }, { new: true, session });
    await EscrowTransaction.create([{ type: 'TOPUP', amount, payee: req.user._id, note: 'Simulated card top-up' }], { session });
    return u;
  });
  res.json({ walletBalance: user.walletBalance });
});

// Simulated payout to bank / Stripe Connect.
export const withdraw = asyncHandler(async (req, res) => {
  const amount = Math.round(Number(req.body.amount));
  if (!amount || amount < 100) throw new ApiError(400, 'Enter a valid amount');
  const user = await withTx(async (session) => {
    const u = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: amount } },
      { $inc: { walletBalance: -amount } },
      { new: true, session }
    );
    if (!u) throw new ApiError(402, 'Insufficient balance');
    await EscrowTransaction.create([{ type: 'WITHDRAWAL', amount, payer: req.user._id, note: 'Simulated payout' }], { session });
    return u;
  });
  res.json({ walletBalance: user.walletBalance });
});
