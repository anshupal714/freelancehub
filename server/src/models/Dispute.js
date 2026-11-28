import mongoose from 'mongoose';

const disputeSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: [true, 'Please explain the dispute'], trim: true, minlength: 20, maxlength: 2000 },
    status: { type: String, enum: ['OPEN', 'RESOLVED'], default: 'OPEN', index: true },
    ruling: { type: String, enum: ['CLIENT', 'FREELANCER'] }, // CLIENT = refund, FREELANCER = payout
    adminNotes: { type: String, maxlength: 2000 },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('Dispute', disputeSchema);
