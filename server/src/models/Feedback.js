import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
    visitType: {
      type: String,
      enum: ['Dine-In', 'Reservation', 'QR Menu', 'Walk-In Queue'],
      default: 'Dine-In',
    },
    aiAnalysis: {
      sentiment: { type: String, enum: ['Positive', 'Neutral', 'Negative'], default: 'Neutral' },
      sentimentScore: { type: Number, default: 0 },
      categories: {
        type: [String],
        default: ['Overall Experience'],
      },
      primaryCategory: { type: String, default: 'Overall Experience' },
      complaints: { type: [String], default: [] },
      highlights: { type: [String], default: [] },
      suggestion: { type: String, default: '' },
      engine: { type: String, default: 'rule-based' },
    },
  },
  { timestamps: true }
);

export const Feedback = mongoose.model('Feedback', feedbackSchema);
