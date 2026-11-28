import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import { listDisputes, getDispute, resolveDispute } from '../controllers/dispute.controller.js';

const r = Router();
r.use(protect, restrictTo('admin'));
r.get('/', listDisputes);
r.get('/:id', getDispute);
r.patch('/:id/resolve', resolveDispute);
export default r;
