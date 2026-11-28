import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getWallet, topUp, withdraw } from '../controllers/wallet.controller.js';

const r = Router();
r.use(protect);
r.get('/', getWallet);
r.post('/topup', topUp);
r.post('/withdraw', withdraw);
export default r;
