import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    category: {
      type: String,
      required: true,
      enum: ['Starters', 'Main Course', 'Desserts', 'Beverages'],
    },
    price: { type: Number, required: true, min: 1 },
    isVeg: { type: Boolean, default: true },
    spiceLevel: {
      type: String,
      enum: ['None', 'Mild', 'Medium', 'Spicy'],
      default: 'Medium',
    },
    prepTimeMinutes: { type: Number, default: 15, min: 2, max: 90 },
    isAvailable: { type: Boolean, default: true },
    isPopular: { type: Boolean, default: false },
    isChefSpecial: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    imageUrl: { type: String, required: true },
    orderCount: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 4.7, min: 1, max: 5 },
    calories: { type: Number, default: 320, min: 0 },
  },
  { timestamps: true }
);

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
