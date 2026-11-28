import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

export const getToken = (req) =>
  req.cookies?.token ||
  (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

export const verifyToken = async (token) => {
  const { id } = jwt.verify(token, process.env.JWT_SECRET);
  return User.findById(id);
};

export const protect = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (!token) throw new ApiError(401, 'Please log in to continue');
  const user = await verifyToken(token);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  req.user = user;
  next();
});

export const optionalAuth = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (token) req.user = await verifyToken(token);
  } catch { /* anonymous */ }
  next();
};

export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission to do that'));
  next();
};
