import mongoose from 'mongoose';

const restaurantInfoSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'DINEZY Kitchen & Dining' },
    tagline: { type: String, default: 'Your Table. Your Time. Your Taste.' },
    description: {
      type: String,
      default:
        'An artisanal contemporary Indian & seasonal bistro crafted for effortless dining — pairing wood-fired flavors with smart reservations, live queue transparency, and AI-guided taste.',
    },
    cuisine: { type: String, default: 'Contemporary Indian & Seasonal Bistro' },
    address: { type: String, default: '42 Terracotta Courtyard, Indiranagar, Bengaluru 560038' },
    phone: { type: String, default: '+91 80 4128 7790' },
    email: { type: String, default: 'hello@dinezy.in' },
    openingHours: {
      type: [
        {
          day: String,
          hours: String,
        },
      ],
      default: [
        { day: 'Monday – Thursday', hours: '12:00 PM – 11:00 PM' },
        { day: 'Friday – Saturday', hours: '12:00 PM – 11:45 PM' },
        { day: 'Sunday', hours: '11:30 AM – 11:00 PM' },
      ],
    },
    timeSlots: {
      type: [String],
      default: ['12:30', '13:30', '14:30', '18:30', '19:30', '20:30', '21:30', '22:15'],
    },
    averageDiningMinutes: { type: Number, default: 42 },
    isOpen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const RestaurantInfo = mongoose.model('RestaurantInfo', restaurantInfoSchema);
