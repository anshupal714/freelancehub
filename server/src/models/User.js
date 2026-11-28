import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email'] },
    password: { type: String, required: true, minlength: [6, 'Password must be at least 6 characters'], select: false },
    // 'user' accounts can act as client AND freelancer; 'admin' resolves disputes.
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // UI mode toggle persisted server-side. Authorization is ownership-based, never mode-based.
    activeMode: { type: String, enum: ['client', 'freelancer'], default: 'client' },
    bio: { type: String, maxlength: 500 },
    skills: [String],
    walletBalance: { type: Number, default: 0, min: 0 }, // integer cents
    rating: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toJSON = function () {
  const o = this.toObject();
  delete o.password;
  delete o.__v;
  return o;
};

export default mongoose.model('User', userSchema);
