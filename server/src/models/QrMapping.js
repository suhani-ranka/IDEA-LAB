import mongoose from 'mongoose';

const qrMappingSchema = new mongoose.Schema(
  {
    tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true, unique: true },
    tableNumber: { type: Number, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    targetUrl: { type: String, required: true },
    qrDataUrl: { type: String, required: true },
    scanCount: { type: Number, default: 0 },
    lastScannedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const QrMapping = mongoose.model('QrMapping', qrMappingSchema);
