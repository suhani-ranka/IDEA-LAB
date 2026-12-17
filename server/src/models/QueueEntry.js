import mongoose from 'mongoose';

const queueEntrySchema = new mongoose.Schema(
  {
    queueNumber: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, default: '', trim: true },
    partySize: { type: Number, required: true, min: 1, max: 16 },
    notes: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Waiting', 'Almost Your Turn', 'Your Turn', 'Served', 'Cancelled'],
      default: 'Waiting',
    },
    estimatedWaitMinutes: { type: Number, default: 15, min: 0 },
    assignedTableNumber: { type: Number, default: null },
    notifiedAt: { type: Date, default: null },
    servedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const QueueEntry = mongoose.model('QueueEntry', queueEntrySchema);
