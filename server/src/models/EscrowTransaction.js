import mongoose from 'mongoose';

// Append-only ledger. Never update or delete rows.
const txSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', index: true },
    type: {
      type: String,
      required: true,
      enum: ['TOPUP', 'WITHDRAWAL', 'ESCROW_FUND', 'ESCROW_RELEASE', 'ESCROW_REFUND', 'PLATFORM_FEE'],
    },
    amount: { type: Number, required: true, min: 0 }, // cents
    payer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    payee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    note: String,
  },
  { timestamps: true }
);

export default mongoose.model('EscrowTransaction', txSchema);
