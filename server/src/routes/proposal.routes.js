import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { myProposals, acceptProposal, withdrawProposal } from '../controllers/proposal.controller.js';

const r = Router();
r.use(protect);
r.get('/mine', myProposals);
r.patch('/:id/accept', acceptProposal);
r.patch('/:id/withdraw', withdrawProposal);
export default r;
