import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerPhone: { type: String, default: '', trim: true },
    tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
    tableNumber: { type: Number, required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    timeSlot: { type: String, required: true },
    guests: { type: Number, required: true, min: 1, max: 20 },
    specialRequests: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled', 'Rejected'],
      default: 'Confirmed',
    },
  },
  { timestamps: true }
);

bookingSchema.index({ tableId: 1, date: 1, timeSlot: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
