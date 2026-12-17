import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema(
  {
    tableNumber: { type: Number, required: true, unique: true, min: 1 },
    label: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 20 },
    section: {
      type: String,
      enum: ['Indoor Lounge', 'Terracotta Patio', 'Chef Counter', 'Private Alcove'],
      default: 'Indoor Lounge',
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Occupied'],
      default: 'Available',
    },
    currentGuestName: { type: String, default: '' },
    currentBookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    currentQueueId: { type: mongoose.Schema.Types.ObjectId, ref: 'QueueEntry', default: null },
  },
  { timestamps: true }
);

export const Table = mongoose.model('Table', tableSchema);
