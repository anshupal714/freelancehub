import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import authRoutes from './routes/auth.routes.js';
import taskRoutes from './routes/task.routes.js';
import proposalRoutes from './routes/proposal.routes.js';
import disputeRoutes from './routes/dispute.routes.js';
import walletRoutes from './routes/wallet.routes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false }), authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/wallet', walletRoutes);
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Local-disk deliverables (used when Cloudinary is not configured)
app.use('/uploads', express.static(path.resolve('uploads'), { setHeaders: (res) => res.setHeader('Content-Disposition', 'attachment') }));

app.use(notFound);
app.use(errorHandler);

export default app;
