import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, default: 1 },
    note: { type: String, maxlength: 2000 },
    links: [String],
    files: [{ url: String, name: String, size: Number, mimetype: String }],
    status: { type: String, enum: ['PENDING_REVIEW', 'APPROVED', 'REVISION_REQUESTED'], default: 'PENDING_REVIEW' },
    revisionNotes: { type: String, maxlength: 2000 },
  },
  { timestamps: true }
);

export default mongoose.model('Submission', submissionSchema);
