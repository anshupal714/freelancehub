import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null for system messages
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    system: { type: Boolean, default: false },
  },
  { timestamps: true }
);

messageSchema.index({ task: 1, createdAt: 1 });

export default mongoose.model('Message', messageSchema);
