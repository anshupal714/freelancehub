import mongoose from 'mongoose';
import { CATEGORIES } from '../utils/helpers.js';

const ratingSub = { rating: { type: Number, min: 1, max: 5 }, comment: { type: String, maxlength: 500 } };

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 20, maxlength: 4000 },
    category: { type: String, enum: CATEGORIES, required: true },
    budget: { type: Number, required: true, min: [500, 'Minimum budget is $5'], max: [1000000, 'Maximum budget is $10,000'], validate: Number.isInteger }, // cents
    deadline: { type: Date, required: true },
    deliverableFormat: { type: String, trim: true, maxlength: 100, default: 'Files / links' },
    skills: { type: [String], validate: (v) => v.length <= 8 },

    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    acceptedProposal: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal' },

    status: {
      type: String,
      enum: ['DRAFT', 'OPEN_FUNDED', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'DISPUTED', 'CANCELLED', 'REFUNDED'],
      default: 'DRAFT',
    },
    statusBeforeDispute: String,
    revisionCount: { type: Number, default: 0 },

    escrowAmount: { type: Number, default: 0 }, // cents currently locked
    escrowStatus: { type: String, enum: ['NONE', 'HELD', 'FROZEN', 'RELEASED', 'REFUNDED'], default: 'NONE' },

    ratingForFreelancer: ratingSub, // given by client
    ratingForClient: ratingSub, // given by freelancer
    completedAt: Date,
  },
  { timestamps: true }
);

taskSchema.index({ status: 1, category: 1, createdAt: -1 });
taskSchema.index({ status: 1, budget: 1 });

export default mongoose.model('Task', taskSchema);
