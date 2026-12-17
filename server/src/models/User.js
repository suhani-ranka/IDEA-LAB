import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, default: '', trim: true },
    dietaryPreference: {
      type: String,
      enum: ['Any', 'Vegetarian', 'Non-Vegetarian', 'Vegan'],
      default: 'Any',
    },
    spicePreference: {
      type: String,
      enum: ['Mild', 'Medium', 'Spicy'],
      default: 'Medium',
    },
    preferredCategories: {
      type: [String],
      default: ['Starters', 'Main Course'],
    },
    budgetMax: { type: Number, default: 800, min: 100, max: 10000 },
    favoriteDishes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' }],
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
