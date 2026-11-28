import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import { parse as parseCookie } from 'cookie';
import app from './app.js';
import connectDB from './config/db.js';
import Task from './models/Task.js';
import { verifyToken } from './middleware/auth.js';
import { isParticipant } from './utils/access.js';
import { createMessage } from './utils/chat.js';
import { setIO } from './utils/socket.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');

const PORT = process.env.PORT || 5000;
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true },
});
setIO(io);

// Authenticate the socket from the httpOnly cookie (or an explicit auth token)
io.use(async (socket, next) => {
  try {
    const cookies = parseCookie(socket.handshake.headers.cookie || '');
    const token = cookies.token || socket.handshake.auth?.token;
    if (!token) return next(new Error('Not authenticated'));
    const user = await verifyToken(token);
    if (!user) return next(new Error('Not authenticated'));
    socket.user = user;
    next();
  } catch {
    next(new Error('Not authenticated'));
  }
});

const authorize = async (socket, taskId) => {
  const task = await Task.findById(taskId).select('client freelancer');
  return task && isParticipant(socket.user, task) ? task : null;
};

io.on('connection', (socket) => {
  socket.on('workspace:join', async (taskId, ack) => {
    try {
      if (!(await authorize(socket, taskId))) return ack?.({ ok: false, error: 'Not allowed' });
      socket.join(`task:${taskId}`);
      ack?.({ ok: true });
    } catch {
      ack?.({ ok: false, error: 'Invalid task' });
    }
  });

  socket.on('message:send', async ({ taskId, text } = {}, ack) => {
    try {
      const body = String(text || '').trim();
      if (!body) return ack?.({ ok: false, error: 'Empty message' });
      if (!(await authorize(socket, taskId))) return ack?.({ ok: false, error: 'Not allowed' });
      await createMessage({ taskId, sender: socket.user._id, text: body.slice(0, 2000) });
      ack?.({ ok: true });
    } catch {
      ack?.({ ok: false, error: 'Could not send' });
    }
  });

  socket.on('typing', ({ taskId } = {}) => {
    if (socket.rooms.has(`task:${taskId}`)) socket.to(`task:${taskId}`).emit('typing', { name: socket.user.name });
  });
});

connectDB()
  .then(() => httpServer.listen(PORT, () => console.log(`API + Socket.io on http://localhost:${PORT}`)))
  .catch((e) => {
    console.error('Failed to start:', e.message);
    process.exit(1);
  });
