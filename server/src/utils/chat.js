import Message from '../models/Message.js';
import { getIO } from './socket.js';

export async function createMessage({ taskId, sender = null, text, system = false }) {
  const msg = await Message.create({ task: taskId, sender, text, system });
  await msg.populate('sender', 'name');
  getIO()?.to(`task:${taskId}`).emit('message:new', msg);
  return msg;
}
