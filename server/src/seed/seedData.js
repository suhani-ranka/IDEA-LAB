import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';
import { User } from '../models/User.js';
import { Table } from '../models/Table.js';
import { MenuItem } from '../models/MenuItem.js';
import { Booking } from '../models/Booking.js';
import { QueueEntry } from '../models/QueueEntry.js';
import { Feedback } from '../models/Feedback.js';
import { QrMapping } from '../models/QrMapping.js';
import { RestaurantInfo } from '../models/RestaurantInfo.js';
import { generateTableQr } from '../services/qrService.js';
import { analyzeFeedbackEntry } from '../services/aiFeedbackAnalyser.js';
import { recalculateQueueWaitTimes } from '../services/aiWaitTime.js';

function formatDateOffset(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function seedIfEmpty() {
  const [existingTables, existingMenu, existingFeedback] = await Promise.all([
    Table.countDocuments(),
    MenuItem.countDocuments(),
    Feedback.countDocuments(),
  ]);
  if (existingTables > 0 && existingMenu > 0 && existingFeedback >= 10) {
    return { seeded: false };
  }

  console.log('[Seed] Populating DINEZY sample restaurant data...');

  await Promise.all([
    RestaurantInfo.deleteMany({}),
    Admin.deleteMany({}),
    User.deleteMany({}),
    Table.deleteMany({}),
    MenuItem.deleteMany({}),
    Booking.deleteMany({}),
    QueueEntry.deleteMany({}),
    Feedback.deleteMany({}),
    QrMapping.deleteMany({}),
  ]);

  // 1. Restaurant Info
  await RestaurantInfo.create({
    name: 'DINEZY Kitchen & Dining',
    tagline: 'Your Table. Your Time. Your Taste.',
    description:
      'An artisanal contemporary Indian & seasonal bistro crafted for effortless dining — pairing wood-fired flavors with smart reservations, live queue transparency, and AI-guided taste.',
    cuisine: 'Contemporary Indian & Wood-Fired Bistro',
    address: '42 Terracotta Courtyard, 100 Feet Road, Indiranagar, Bengaluru 560038',
    phone: '+91 80 4128 7790',
    email: 'hello@dinezy.in',
    openingHours: [
      { day: 'Monday – Thursday', hours: '12:00 PM – 11:00 PM' },
      { day: 'Friday – Saturday', hours: '12:00 PM – 11:45 PM' },
      { day: 'Sunday', hours: '11:30 AM – 11:00 PM' },
    ],
    timeSlots: ['12:30', '13:30', '14:30', '18:30', '19:30', '20:30', '21:30', '22:15'],
    averageDiningMinutes: 42,
    isOpen: true,
  });

  // 2. Owner & Customers
  const ownerHash = await bcrypt.hash('owner123', 10);
  await Admin.create({
    name: 'Vikramaditya Rao',
    email: 'owner@dinezy.in',
    passwordHash: ownerHash,
    role: 'owner',
    restaurantName: 'DINEZY Kitchen & Dining',
  });

  const custHash = await bcrypt.hash('customer123', 10);
  const aarav = await User.create({
    name: 'Aarav Sharma',
    email: 'aarav@dinezy.in',
    passwordHash: custHash,
    phone: '+91 98450 11223',
    dietaryPreference: 'Vegetarian',
    spicePreference: 'Medium',
    preferredCategories: ['Starters', 'Main Course', 'Desserts'],
    budgetMax: 650,
  });

  const meera = await User.create({
    name: 'Meera Nair',
    email: 'meera@dinezy.in',
    passwordHash: custHash,
    phone: '+91 98801 44556',
    dietaryPreference: 'Non-Vegetarian',
    spicePreference: 'Spicy',
    preferredCategories: ['Starters', 'Main Course'],
    budgetMax: 800,
  });

  // 3. Menu Items (16 rich dishes with ₹ prices)
  const menuItems = await MenuItem.insertMany([
    // Starters
    {
      name: 'Charred Malai Paneer Tikka',
      description: 'Cottage cheese marinated in cardamom yogurt and smoked over charcoal, served with emerald mint chutney and pickled shallots.',
      category: 'Starters',
      price: 295,
      isVeg: true,
      spiceLevel: 'Medium',
      prepTimeMinutes: 14,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: true,
      tags: ['smoky', 'tandoor', 'creamy', 'signature', 'gluten-free'],
      imageUrl: '/images/starter-tikka.jpg',
      orderCount: 184,
      rating: 4.9,
      calories: 310,
    },
    {
      name: 'Crispy Lotus Stem & Tamarind Glaze',
      description: 'Thinly sliced lotus stem wok-tossed with honey-tamarind glaze, toasted sesame, and crushed Kashmiri chilies.',
      category: 'Starters',
      price: 265,
      isVeg: true,
      spiceLevel: 'Medium',
      prepTimeMinutes: 12,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: false,
      tags: ['crispy', 'tangy', 'vegan', 'shareable'],
      imageUrl: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=900&q=80',
      orderCount: 142,
      rating: 4.7,
      calories: 245,
    },
    {
      name: 'Guntur Pepper Chicken Skewers',
      description: 'Free-range chicken morsels seared with roasted Tellicherry pepper, curry leaf oil, and charred lime.',
      category: 'Starters',
      price: 345,
      isVeg: false,
      spiceLevel: 'Spicy',
      prepTimeMinutes: 16,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: false,
      tags: ['spicy', 'grilled', 'protein', 'gluten-free'],
      imageUrl: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=900&q=80',
      orderCount: 163,
      rating: 4.8,
      calories: 340,
    },
    {
      name: 'Truffle Edamame & Herb Croquettes',
      description: 'Crisp golden herb-crusted croquettes over roasted garlic aioli and micro-basil.',
      category: 'Starters',
      price: 280,
      isVeg: true,
      spiceLevel: 'Mild',
      prepTimeMinutes: 12,
      isAvailable: true,
      isPopular: false,
      isChefSpecial: false,
      tags: ['truffle', 'crispy', 'creamy'],
      imageUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80',
      orderCount: 89,
      rating: 4.6,
      calories: 270,
    },

    // Main Course
    {
      name: 'Smoked Heritage Butter Chicken',
      description: 'Tandoor-roasted chicken simmered in velvety heirloom tomato & fenugreek makhani gravy, paired with blistered garlic naan.',
      category: 'Main Course',
      price: 495,
      isVeg: false,
      spiceLevel: 'Mild',
      prepTimeMinutes: 20,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: true,
      tags: ['creamy', 'signature', 'rich', 'comfort'],
      imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=80',
      orderCount: 245,
      rating: 4.9,
      calories: 560,
    },
    {
      name: 'Royal Saffron Subz Dum Biryani',
      description: 'Aged basmati slow-cooked in a sealed earthen handi with charred seasonal vegetables, saffron milk, rose water, and burhani raita.',
      category: 'Main Course',
      price: 420,
      isVeg: true,
      spiceLevel: 'Medium',
      prepTimeMinutes: 22,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: true,
      tags: ['aromatic', 'saffron', 'signature', 'gluten-free'],
      imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
      orderCount: 198,
      rating: 4.8,
      calories: 480,
    },
    {
      name: 'Wild Mushroom & Black Garlic Risotto',
      description: 'Creamy arborio rice folded with roasted porcini, aged parmesan crisp, and cold-pressed truffle oil.',
      category: 'Main Course',
      price: 460,
      isVeg: true,
      spiceLevel: 'Mild',
      prepTimeMinutes: 18,
      isAvailable: true,
      isPopular: false,
      isChefSpecial: false,
      tags: ['truffle', 'creamy', 'bistro', 'gluten-free'],
      imageUrl: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=900&q=80',
      orderCount: 112,
      rating: 4.7,
      calories: 440,
    },
    {
      name: '24-Hour Dal Terracotta & Chur Chur Naan',
      description: 'Slow-simmered black urad lentils finished with cultured white butter, paired with flaky tandoori chur chur naan.',
      category: 'Main Course',
      price: 380,
      isVeg: true,
      spiceLevel: 'Mild',
      prepTimeMinutes: 15,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: false,
      tags: ['comfort', 'rich', 'signature'],
      imageUrl: '/images/hero-dining.jpg',
      orderCount: 176,
      rating: 4.8,
      calories: 490,
    },
    {
      name: 'Malabar Coconut Prawn Curry',
      description: 'Wild tiger prawns poached in toasted coconut milk, kokum, and fresh curry leaves with steamed red matta rice.',
      category: 'Main Course',
      price: 585,
      isVeg: false,
      spiceLevel: 'Medium',
      prepTimeMinutes: 20,
      isAvailable: true,
      isPopular: false,
      isChefSpecial: true,
      tags: ['coastal', 'coconut', 'seafood', 'gluten-free'],
      imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      orderCount: 121,
      rating: 4.8,
      calories: 470,
    },
    {
      name: 'Wood-Fired Burrata & Pesto Flatbread',
      description: 'Sourdough flatbread blistered in our stone oven with fresh burrata, basil pesto, and blistered cherry tomatoes.',
      category: 'Main Course',
      price: 440,
      isVeg: true,
      spiceLevel: 'Mild',
      prepTimeMinutes: 14,
      isAvailable: true,
      isPopular: false,
      isChefSpecial: false,
      tags: ['bistro', 'wood-fired', 'creamy'],
      imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80',
      orderCount: 95,
      rating: 4.6,
      calories: 430,
    },

    // Desserts
    {
      name: 'Dark Chocolate & Espresso Ganache Tart',
      description: '70% single-origin dark chocolate ganache in a sea-salt cocoa crust with roasted hazelnut crumble and berry coulis.',
      category: 'Desserts',
      price: 275,
      isVeg: true,
      spiceLevel: 'None',
      prepTimeMinutes: 8,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: true,
      tags: ['chocolate', 'sweet', 'rich', 'signature'],
      imageUrl: '/images/dessert-tart.jpg',
      orderCount: 158,
      rating: 4.9,
      calories: 360,
    },
    {
      name: 'Saffron Pistachio Tres Leches',
      description: 'Cloud-soft cardamom sponge soaked in saffron-infused three-milk reduction with crushed Iranian pistachios and rose petals.',
      category: 'Desserts',
      price: 255,
      isVeg: true,
      spiceLevel: 'None',
      prepTimeMinutes: 7,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: false,
      tags: ['saffron', 'sweet', 'creamy', 'festive'],
      imageUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
      orderCount: 134,
      rating: 4.8,
      calories: 320,
    },
    {
      name: 'Warm Jaggery & Fig Sticky Pudding',
      description: 'Spiced date and fig pudding glazed with palm jaggery caramel and vanilla bean gelato.',
      category: 'Desserts',
      price: 240,
      isVeg: true,
      spiceLevel: 'None',
      prepTimeMinutes: 10,
      isAvailable: true,
      isPopular: false,
      isChefSpecial: false,
      tags: ['warm', 'sweet', 'comfort'],
      imageUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=80',
      orderCount: 77,
      rating: 4.7,
      calories: 340,
    },

    // Beverages
    {
      name: 'Spiced Alphonso Mango & Rosemary Spritz',
      description: 'Fresh Alphonso mango puree shaken with charred rosemary, black salt, lime, and sparkling tonic.',
      category: 'Beverages',
      price: 195,
      isVeg: true,
      spiceLevel: 'None',
      prepTimeMinutes: 5,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: true,
      tags: ['refreshing', 'citrus', 'vegan', 'craft-mocktail'],
      imageUrl: '/images/beverage-spritz.jpg',
      orderCount: 210,
      rating: 4.9,
      calories: 120,
    },
    {
      name: 'Iced Masala Espresso & Cardamom Latte',
      description: 'Double-shot estate espresso layered over cold oat-dairy blend steeped with green cardamom and cinnamon.',
      category: 'Beverages',
      price: 215,
      isVeg: true,
      spiceLevel: 'None',
      prepTimeMinutes: 5,
      isAvailable: true,
      isPopular: true,
      isChefSpecial: false,
      tags: ['coffee', 'spiced', 'chilled'],
      imageUrl: '/images/beverage-chai-latte.jpg',
      orderCount: 168,
      rating: 4.8,
      calories: 145,
    },
    {
      name: 'Kokum Hibiscus Botanical Cooler',
      description: 'Sun-dried Konkan kokum steeped with hibiscus petals, crushed ginger, and sparkling soda.',
      category: 'Beverages',
      price: 180,
      isVeg: true,
      spiceLevel: 'None',
      prepTimeMinutes: 4,
      isAvailable: true,
      isPopular: false,
      isChefSpecial: false,
      tags: ['tangy', 'vegan', 'refreshing', 'gluten-free'],
      imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80',
      orderCount: 119,
      rating: 4.7,
      calories: 95,
    },
  ]);

  // Add a couple favorites for Aarav
  aarav.favoriteDishes = [menuItems[0]._id, menuItems[5]._id, menuItems[10]._id];
  await aarav.save();

  // 4. Tables (10 tables across sections)
  const tables = await Table.insertMany([
    { tableNumber: 1, label: 'T1', capacity: 2, section: 'Terracotta Patio', status: 'Available' },
    { tableNumber: 2, label: 'T2', capacity: 2, section: 'Terracotta Patio', status: 'Occupied', currentGuestName: 'Rohan Kulkarni' },
    { tableNumber: 3, label: 'T3', capacity: 4, section: 'Indoor Lounge', status: 'Occupied', currentGuestName: 'Ananya Verma' },
    { tableNumber: 4, label: 'T4', capacity: 4, section: 'Indoor Lounge', status: 'Available' },
    { tableNumber: 5, label: 'T5', capacity: 4, section: 'Indoor Lounge', status: 'Reserved', currentGuestName: 'Aarav Sharma' },
    { tableNumber: 6, label: 'T6', capacity: 6, section: 'Indoor Lounge', status: 'Occupied', currentGuestName: 'Kabir Mehta' },
    { tableNumber: 7, label: 'T7', capacity: 6, section: 'Private Alcove', status: 'Available' },
    { tableNumber: 8, label: 'T8', capacity: 8, section: 'Private Alcove', status: 'Available' },
    { tableNumber: 9, label: 'T9', capacity: 2, section: 'Chef Counter', status: 'Occupied', currentGuestName: 'Nisha Krishnan' },
    { tableNumber: 10, label: 'T10', capacity: 4, section: 'Chef Counter', status: 'Available' },
  ]);

  // 5. Generate QR codes for all 10 tables
  for (const tbl of tables) {
    await generateTableQr(tbl, process.env.CLIENT_URL || 'http://localhost:5173');
  }

  // 6. Sample Bookings
  const today = formatDateOffset(0);
  const tomorrow = formatDateOffset(1);
  const yesterday = formatDateOffset(-1);

  const createdBookings = await Booking.insertMany([
    {
      bookingCode: 'DNZ-1024',
      userId: aarav._id,
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav@dinezy.in',
      customerPhone: '+91 98450 11223',
      tableId: tables[4]._id,
      tableNumber: 5,
      date: today,
      timeSlot: '20:30',
      guests: 4,
      specialRequests: 'Corner table near warm lighting',
      status: 'Confirmed',
    },
    {
      bookingCode: 'DNZ-1025',
      userId: meera._id,
      customerName: 'Meera Nair',
      customerEmail: 'meera@dinezy.in',
      customerPhone: '+91 98801 44556',
      tableId: tables[6]._id,
      tableNumber: 7,
      date: tomorrow,
      timeSlot: '19:30',
      guests: 5,
      specialRequests: 'Birthday dessert surprise',
      status: 'Confirmed',
    },
    {
      bookingCode: 'DNZ-1026',
      customerName: 'Siddharth Joshi',
      customerEmail: 'siddharth@example.com',
      customerPhone: '+91 99001 22334',
      tableId: tables[2]._id,
      tableNumber: 3,
      date: today,
      timeSlot: '19:30',
      guests: 4,
      status: 'Seated',
    },
    {
      bookingCode: 'DNZ-1027',
      customerName: 'Priya Menon',
      customerEmail: 'priya@example.com',
      customerPhone: '+91 97400 88991',
      tableId: tables[7]._id,
      tableNumber: 8,
      date: today,
      timeSlot: '21:30',
      guests: 7,
      specialRequests: 'Jain starter options for 2 guests',
      status: 'Pending',
    },
    {
      bookingCode: 'DNZ-1019',
      userId: aarav._id,
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav@dinezy.in',
      customerPhone: '+91 98450 11223',
      tableId: tables[0]._id,
      tableNumber: 1,
      date: yesterday,
      timeSlot: '20:30',
      guests: 2,
      status: 'Completed',
    },
    {
      bookingCode: 'DNZ-1021',
      customerName: 'Devika Kapoor',
      customerEmail: 'devika@example.com',
      customerPhone: '+91 98112 33445',
      tableId: tables[3]._id,
      tableNumber: 4,
      date: today,
      timeSlot: '18:30',
      guests: 3,
      status: 'Completed',
    },
  ]);

  // Sync T5 booking ref
  tables[4].currentBookingId = createdBookings[0]._id;
  await tables[4].save();

  // 7. Live Queue Entries
  await QueueEntry.insertMany([
    {
      queueNumber: 'Q-001',
      customerName: 'Riya Deshmukh',
      customerPhone: '+91 98200 55110',
      partySize: 2,
      notes: 'Patio preferred if open',
      status: 'Almost Your Turn',
      estimatedWaitMinutes: 4,
    },
    {
      queueNumber: 'Q-002',
      customerName: 'Arjun Malhotra',
      customerPhone: '+91 98765 43210',
      partySize: 4,
      status: 'Waiting',
      estimatedWaitMinutes: 14,
    },
    {
      queueNumber: 'Q-003',
      customerName: 'Sneha Iyer',
      customerPhone: '+91 99160 77889',
      partySize: 3,
      status: 'Waiting',
      estimatedWaitMinutes: 22,
    },
  ]);
  await recalculateQueueWaitTimes();

  // 8. Customer Feedback (varied sentiments & categories for rich AI analysis)
  const rawReviews = [
    {
      userId: aarav._id,
      customerName: 'Aarav Sharma',
      rating: 5,
      visitType: 'Reservation',
      comment:
        'Charred Malai Paneer Tikka and Saffron Biryani were extraordinary! Booking a table took 20 seconds and our terracotta patio seat was ready right on time.',
    },
    {
      customerName: 'Ishita Sen',
      rating: 5,
      visitType: 'QR Menu',
      comment:
        'Loved scanning the table QR code to explore vegetarian dishes instantly without installing any app. The Mango Rosemary Spritz is super refreshing and the warm ambience feels serene.',
    },
    {
      customerName: 'Rahul Nair',
      rating: 4,
      visitType: 'Dine-In',
      comment:
        'Smoked Butter Chicken and Dal Terracotta were rich and delicious. Staff was polite and attentive throughout dinner.',
    },
    {
      customerName: 'Kavya Reddy',
      rating: 2,
      visitType: 'Walk-In Queue',
      comment:
        'The food tasted good, especially the starter, but service was quite slow during Friday rush and our biryani arrived slightly cold after a long wait.',
    },
    {
      customerName: 'Nikhil Bansal',
      rating: 3,
      visitType: 'Dine-In',
      comment:
        'Ambience and lighting are beautiful, though a few main course dishes feel slightly expensive for the portion size.',
    },
    {
      customerName: 'Zoya Khan',
      rating: 5,
      visitType: 'QR Menu',
      comment:
        'The AI Dining Assistant recommended the Dark Chocolate Ganache Tart under ₹300 and it was phenomenal! Best dessert in Indiranagar.',
    },
    {
      customerName: 'Pranav Kulkarni',
      rating: 2,
      visitType: 'Walk-In Queue',
      comment:
        'Wait time on Saturday night was longer than expected and the indoor lounge got quite noisy near the kitchen pass.',
    },
    {
      customerName: 'Tara Krishnan',
      rating: 4,
      visitType: 'Reservation',
      comment:
        'Wonderful overall experience. The staff checked on our spice preference and the live queue tracker kept our friends updated.',
    },
    {
      customerName: 'Aditya Bose',
      rating: 5,
      visitType: 'Dine-In',
      comment:
        'Great value lunch, fresh ingredients, and super friendly servers. Will definitely recommend DINEZY to colleagues.',
    },
    {
      customerName: 'Simran Gill',
      rating: 3,
      visitType: 'Dine-In',
      comment:
        'Drinks were quick and tasty, however the table took an extra 15 minutes to be cleared and pricing for coastal dishes is on the higher side.',
    },
  ];

  const analyzedReviews = await Promise.all(
    rawReviews.map(async (rev) => ({
      ...rev,
      aiAnalysis: await analyzeFeedbackEntry(rev),
    }))
  );
  await Feedback.insertMany(analyzedReviews);

  console.log('[Seed] DINEZY seed data populated successfully.');
  return { seeded: true };
}
