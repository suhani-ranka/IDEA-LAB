import express from 'express';
import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';
import { Booking } from '../models/Booking.js';
import { Table } from '../models/Table.js';
import { QueueEntry } from '../models/QueueEntry.js';
import { MenuItem } from '../models/MenuItem.js';
import { Feedback } from '../models/Feedback.js';
import { requireOwner, signToken } from '../middleware/auth.js';
import { predictWaitTime } from '../services/aiWaitTime.js';

const router = express.Router();

function getTodayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid owner credentials.' });
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid owner credentials.' });
    }

    const token = signToken({ id: admin._id, type: 'owner', role: admin.role });
    res.json({
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        restaurantName: admin.restaurantName,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Owner login failed.', error: err.message });
  }
});

router.get('/me', requireOwner, async (req, res) => {
  res.json({ admin: req.admin });
});

router.get('/dashboard', requireOwner, async (_req, res) => {
  try {
    const today = getTodayStr();
    const [
      totalBookings,
      todaysReservations,
      tables,
      activeQueue,
      recentBookings,
      allBookings,
      waitPrediction,
      popularDishes,
      feedbackCount,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ date: today, status: { $in: ['Pending', 'Confirmed', 'Seated'] } }),
      Table.find().sort({ tableNumber: 1 }).lean(),
      QueueEntry.find({ status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] } })
        .sort({ createdAt: 1 })
        .lean(),
      Booking.find().sort({ createdAt: -1 }).limit(6).lean(),
      Booking.find().lean(),
      predictWaitTime({ partySize: 2 }),
      MenuItem.find().sort({ orderCount: -1 }).limit(5).lean(),
      Feedback.countDocuments(),
    ]);

    const availableTables = tables.filter((t) => t.status === 'Available').length;
    const occupiedTables = tables.filter((t) => t.status === 'Occupied').length;
    const reservedTables = tables.filter((t) => t.status === 'Reserved').length;

    // Daily booking overview by time slot & status
    const slotMap = {};
    for (const b of allBookings) {
      if (!slotMap[b.timeSlot]) {
        slotMap[b.timeSlot] = { timeSlot: b.timeSlot, bookings: 0, guests: 0 };
      }
      slotMap[b.timeSlot].bookings += 1;
      slotMap[b.timeSlot].guests += b.guests || 0;
    }
    const slotOverview = Object.values(slotMap).sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));

    // Status distribution
    const statusMap = {};
    for (const b of allBookings) {
      statusMap[b.status] = (statusMap[b.status] || 0) + 1;
    }
    const statusBreakdown = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

    res.json({
      stats: {
        totalBookings,
        todaysReservations,
        availableTables,
        occupiedTables,
        reservedTables,
        totalTables: tables.length,
        customersWaiting: activeQueue.length,
        estimatedWaitMinutes: waitPrediction.estimatedMinutes,
        waitRangeText: waitPrediction.rangeText,
        feedbackCount,
      },
      recentBookings,
      queuePreview: activeQueue.slice(0, 5).map((q, idx) => ({ ...q, position: idx + 1 })),
      slotOverview,
      statusBreakdown,
      popularDishes,
      tables,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load dashboard data.', error: err.message });
  }
});

export default router;
