import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const cookieOpts = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production' || process.env.COOKIE_SAMESITE === 'none',
  sameSite: process.env.COOKIE_SAMESITE || 'lax',
});

const sendAuth = (res, user, status = 200) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.cookie('token', token, { ...cookieOpts(), maxAge: 7 * 24 * 3600 * 1000 });
  res.status(status).json({ user, token });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, mode } = req.body;
  if (!name || !email || !password) throw new ApiError(400, 'Name, email and password are required');
  if (await User.findOne({ email: String(email).toLowerCase() })) throw new ApiError(409, 'Email already registered');
  const user = await User.create({ name, email, password, activeMode: mode === 'freelancer' ? 'freelancer' : 'client' });
  sendAuth(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Incorrect email or password');
  sendAuth(res, user);
});

export const logout = (req, res) => {
  res.clearCookie('token', cookieOpts());
  res.json({ message: 'Logged out' });
};

export const me = (req, res) => res.json({ user: req.user });

export const switchMode = asyncHandler(async (req, res) => {
  const { mode } = req.body;
  if (!['client', 'freelancer'].includes(mode)) throw new ApiError(400, 'Mode must be client or freelancer');
  req.user.activeMode = mode;
  await req.user.save();
  res.json({ user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, skills } = req.body;
  if (name) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  if (Array.isArray(skills)) req.user.skills = skills.slice(0, 15);
  await req.user.save();
  res.json({ user: req.user });
});
