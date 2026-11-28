import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import Proposal from '../models/Proposal.js';
import Submission from '../models/Submission.js';
import EscrowTransaction from '../models/EscrowTransaction.js';
import Message from '../models/Message.js';
import Dispute from '../models/Dispute.js';

await connectDB();
await Promise.all([User, Task, Proposal, Submission, EscrowTransaction, Message, Dispute].map((m) => m.deleteMany({})));

await User.create({ name: 'Admin', email: 'admin@freelancehub.com', password: 'Admin@123', role: 'admin' });
const client = await User.create({ name: 'Cora Client', email: 'client@demo.com', password: 'Demo@123', walletBalance: 100000, rating: { avg: 4.8, count: 12 } });
await User.create({ name: 'Felix Freelancer', email: 'freelancer@demo.com', password: 'Demo@123', activeMode: 'freelancer', skills: ['React', 'Figma', 'Copywriting'], rating: { avg: 4.9, count: 21 } });

const day = 86400000;
const samples = [
  ['Fix responsive navbar bug in React app', 'Navbar overlaps hero on mobile Safari. Need a clean CSS fix and a short note on the cause.', 'Web Dev', 6000, ['React', 'CSS'], 'Pull request link'],
  ['Design a logo for a coffee roastery', 'Minimal wordmark plus icon. Two concepts, one revision round.', 'Design', 9000, ['Illustrator', 'Branding'], 'SVG + PNG'],
  ['Write 4 product descriptions (150 words each)', 'Eco-friendly yoga accessories. Friendly tone, SEO-aware.', 'Writing', 4000, ['Copywriting', 'SEO'], 'Google Doc'],
  ['Clean and dedupe a 5k-row customer CSV', 'Normalize phone numbers, remove duplicate emails, flag invalid rows.', 'Data Entry', 3500, ['Excel', 'Data cleaning'], 'CSV'],
  ['Edit a 60-second Instagram Reel', 'Raw footage provided. Add captions, music and a punchy cut.', 'Video Editing', 7500, ['Premiere', 'Captions'], 'MP4 (1080x1920)'],
  ['Build a landing page from a Figma file', 'One page, responsive, deployed to Netlify.', 'Web Dev', 12000, ['HTML', 'Tailwind'], 'Repo + live URL'],
];
for (const [i, [title, description, category, budget, skills, deliverableFormat]] of samples.entries()) {
  const t = await Task.create({
    title, description, category, budget, skills, deliverableFormat, client: client._id,
    deadline: new Date(Date.now() + (5 + i * 2) * day),
    status: 'OPEN_FUNDED', escrowAmount: budget, escrowStatus: 'HELD',
  });
  await EscrowTransaction.create({ task: t._id, type: 'ESCROW_FUND', amount: budget, payer: client._id, note: 'Seeded' });
  await User.updateOne({ _id: client._id }, { $inc: { walletBalance: -budget } });
}
console.log('Seeded.\n admin@freelancehub.com / Admin@123\n client@demo.com / Demo@123\n freelancer@demo.com / Demo@123');
await mongoose.disconnect();
