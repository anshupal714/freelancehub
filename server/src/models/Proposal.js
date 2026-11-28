import mongoose from 'mongoose';

const proposalSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coverLetter: { type: String, required: [true, 'Cover letter is required'], trim: true, minlength: 20, maxlength: 1500 },
    bidAmount: { type: Number, required: true, min: 500, validate: Number.isInteger }, // cents
    deliveryDays: { type: Number, required: true, min: 1, max: 90 },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'], default: 'PENDING' },
  },
  { timestamps: true }
);

proposalSchema.index({ task: 1, freelancer: 1 }, { unique: true }); // one bid per freelancer per task

export default mongoose.model('Proposal', proposalSchema);
