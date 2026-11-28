import { Router } from 'express';
import { protect, optionalAuth } from '../middleware/auth.js';
import { upload, storeFiles } from '../middleware/upload.js';
import * as t from '../controllers/task.controller.js';
import * as p from '../controllers/proposal.controller.js';
import * as s from '../controllers/submission.controller.js';
import { listMessages } from '../controllers/message.controller.js';
import { raiseDispute } from '../controllers/dispute.controller.js';

const r = Router();

r.get('/', t.listTasks);
r.post('/', protect, t.createTask);
// must stay above '/:id'
r.get('/mine/client', protect, t.myClientTasks);
r.get('/mine/freelancer', protect, t.myFreelancerTasks);

r.get('/:id', optionalAuth, t.getTask);
r.patch('/:id', protect, t.updateTask);
r.delete('/:id', protect, t.deleteTask);

// Escrow lifecycle
r.post('/:id/fund', protect, t.fundTask);
r.post('/:id/cancel', protect, t.cancelTask);
r.post('/:id/approve', protect, s.approveWork);
r.post('/:id/revision', protect, s.requestRevision);
r.post('/:id/rate', protect, t.rateTask);
r.post('/:id/disputes', protect, raiseDispute);

// Proposals
r.post('/:taskId/proposals', protect, p.createProposal);
r.get('/:taskId/proposals', protect, p.listTaskProposals);

// Workspace
r.get('/:id/submissions', protect, s.listSubmissions);
r.post('/:id/submissions', protect, upload.array('files', 5), storeFiles, s.submitWork);
r.get('/:id/messages', protect, listMessages);

export default r;
