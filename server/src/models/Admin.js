import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: 'owner', enum: ['owner', 'manager'] },
    restaurantName: { type: String, default: 'DINEZY Kitchen & Dining' },
  },
  { timestamps: true }
);

export const Admin = mongoose.model('Admin', adminSchema);
