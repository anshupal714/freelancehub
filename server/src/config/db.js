import dns from 'dns';
import mongoose from 'mongoose';

// Some networks block SRV lookups needed for mongodb+srv:// URIs.
dns.setServers(['8.8.8.8', '1.1.1.1']);

export default async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}