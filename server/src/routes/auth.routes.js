import { Router } from 'express';
import { register, login, logout, me, switchMode, updateProfile } from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';

const r = Router();
r.post('/register', register);
r.post('/login', login);
r.post('/logout', logout);
r.get('/me', protect, me);
r.patch('/mode', protect, switchMode);
r.patch('/profile', protect, updateProfile);
export default r;
