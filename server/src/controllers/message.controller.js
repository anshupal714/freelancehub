import Task from '../models/Task.js';
import Message from '../models/Message.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import { isParticipant } from '../utils/access.js';

export const listMessages = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  if (!isParticipant(req.user, task)) throw new ApiError(403, 'Not allowed');
  const messages = await Message.find({ task: task._id }).sort({ createdAt: 1 }).limit(500).populate('sender', 'name');
  res.json({ messages });
});
