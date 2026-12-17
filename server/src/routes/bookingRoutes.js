import express from 'express';
import { Booking } from '../models/Booking.js';
import { Table } from '../models/Table.js';
import { optionalCustomer, requireCustomer, requireOwner } from '../middleware/auth.js';
import { recalculateQueueWaitTimes } from '../services/aiWaitTime.js';
import { emitEvent } from '../services/socketService.js';

const router = express.Router();

async function generateBookingCode() {
  for (let i = 0; i < 8; i++) {
    const code = `DNZ-${Math.floor(1000 + Math.random() * 9000)}`;
    const exists = await Booking.exists({ bookingCode: code });
    if (!exists) return code;
  }
  return `DNZ-${Date.now().toString().slice(-5)}`;
}

router.post('/', optionalCustomer, async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      tableId,
      date,
      timeSlot,
      guests,
      specialRequests,
    } = req.body;

    if (!customerName || !customerEmail || !tableId || !date || !timeSlot || !guests) {
      return res.status(400).json({ message: 'Please fill in all required reservation fields.' });
    }

    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ message: 'Selected table was not found.' });
    }

    const guestCount = Number(guests);
    if (guestCount > table.capacity) {
      return res.status(400).json({
        message: `Table #${table.tableNumber} accommodates up to ${table.capacity} guests.`,
      });
    }

    // Prevent double booking on the same table, date, and time slot
    const conflict = await Booking.findOne({
      tableId: table._id,
      date,
      timeSlot,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });

    if (conflict) {
      return res.status(409).json({
        message: `Table #${table.tableNumber} is already booked on ${date} at ${timeSlot}. Please pick another table or slot.`,
      });
    }

    const bookingCode = await generateBookingCode();
    const booking = await Booking.create({
      bookingCode,
      userId: req.user?._id || null,
      customerName: customerName.trim(),
      customerEmail: customerEmail.toLowerCase().trim(),
      customerPhone: customerPhone?.trim() || '',
      tableId: table._id,
      tableNumber: table.tableNumber,
      date,
      timeSlot,
      guests: guestCount,
      specialRequests: specialRequests?.trim() || '',
      status: 'Confirmed',
    });

    // If booking is for today and table is currently available, mark Reserved if within 90 mins or leave floor synced
    const todayStr = new Date().toISOString().slice(0, 10);
    if (date === todayStr && table.status === 'Available') {
      const [sh, sm] = timeSlot.split(':').map(Number);
      const now = new Date();
      const diffMins = sh * 60 + sm - (now.getHours() * 60 + now.getMinutes());
      if (diffMins >= -15 && diffMins <= 90) {
        table.status = 'Reserved';
        table.currentGuestName = booking.customerName;
        table.currentBookingId = booking._id;
        await table.save();
        emitEvent('table:updated', { action: 'reserved', table });
      }
    }

    await recalculateQueueWaitTimes();
    emitEvent('booking:updated', { action: 'created', booking });
    emitEvent('waittime:updated', {});

    res.status(201).json({
      message: `Table #${table.tableNumber} reserved! Booking ID: ${booking.bookingCode}`,
      booking,
    });
  } catch (err) {
    res.status(400).json({ message: 'Failed to create reservation.', error: err.message });
  }
});

router.get('/my', requireCustomer, async (req, res) => {
  try {
    const bookings = await Booking.find({
      $or: [{ userId: req.user._id }, { customerEmail: req.user.email }],
    })
      .sort({ date: -1, timeSlot: -1, createdAt: -1 })
      .lean();
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load your bookings.', error: err.message });
  }
});

router.get('/status/:bookingCode', async (req, res) => {
  try {
    const code = req.params.bookingCode.trim().toUpperCase();
    const booking = await Booking.findOne({ bookingCode: code }).populate('tableId').lean();
    if (!booking) {
      return res.status(404).json({ message: `No booking found with ID ${code}.` });
    }
    res.json({ booking });
  } catch (err) {
    res.status(500).json({ message: 'Failed to check booking status.', error: err.message });
  }
});

router.patch('/:id/cancel', optionalCustomer, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    // If customer logged in, ensure ownership unless bookingCode matches in body
    if (req.user) {
      const owns =
        String(booking.userId) === String(req.user._id) ||
        booking.customerEmail === req.user.email;
      if (!owns) {
        return res.status(403).json({ message: 'You can only cancel your own bookings.' });
      }
    } else if (req.body?.bookingCode?.toUpperCase() !== booking.bookingCode) {
      return res.status(401).json({ message: 'Please log in or provide booking code to cancel.' });
    }

    if (['Cancelled', 'Completed'].includes(booking.status)) {
      return res.status(400).json({ message: `Booking is already ${booking.status}.` });
    }

    booking.status = 'Cancelled';
    await booking.save();

    // Release table if this booking was holding it
    await Table.updateOne(
      { currentBookingId: booking._id },
      { $set: { status: 'Available', currentGuestName: '', currentBookingId: null } }
    );

    await recalculateQueueWaitTimes();
    emitEvent('booking:updated', { action: 'cancelled', booking });
    emitEvent('table:updated', {});
    emitEvent('waittime:updated', {});

    res.json({ message: `Booking ${booking.bookingCode} has been cancelled.`, booking });
  } catch (err) {
    res.status(400).json({ message: 'Could not cancel booking.', error: err.message });
  }
});

// Owner booking endpoints
router.get('/', requireOwner, async (req, res) => {
  try {
    const { date, status, search } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (status && status !== 'All') filter.status = status;
    if (search) {
      filter.$or = [
        { bookingCode: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerEmail: { $regex: search, $options: 'i' } },
      ];
    }

    const bookings = await Booking.find(filter).sort({ date: -1, timeSlot: 1, createdAt: -1 }).lean();
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load bookings.', error: err.message });
  }
});

router.patch('/:id/status', requireOwner, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled', 'Rejected'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status.' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    booking.status = status;
    await booking.save();

    const table = await Table.findById(booking.tableId);
    if (table) {
      if (status === 'Seated') {
        table.status = 'Occupied';
        table.currentGuestName = booking.customerName;
        table.currentBookingId = booking._id;
        await table.save();
      } else if (status === 'Confirmed') {
        const todayStr = new Date().toISOString().slice(0, 10);
        if (booking.date === todayStr && table.status === 'Available') {
          table.status = 'Reserved';
          table.currentGuestName = booking.customerName;
          table.currentBookingId = booking._id;
          await table.save();
        }
      } else if (['Completed', 'Cancelled', 'Rejected'].includes(status)) {
        if (String(table.currentBookingId) === String(booking._id)) {
          table.status = 'Available';
          table.currentGuestName = '';
          table.currentBookingId = null;
          await table.save();
        }
      }
    }

    await recalculateQueueWaitTimes();
    emitEvent('booking:updated', { action: 'status', booking });
    emitEvent('table:updated', {});
    emitEvent('waittime:updated', {});

    res.json({ message: `Booking ${booking.bookingCode} marked as ${status}.`, booking });
  } catch (err) {
    res.status(400).json({ message: 'Could not update booking status.', error: err.message });
  }
});

router.put('/:id', requireOwner, async (req, res) => {
  try {
    const { date, timeSlot, guests, tableId, specialRequests } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    const nextTableId = tableId || booking.tableId;
    const nextDate = date || booking.date;
    const nextSlot = timeSlot || booking.timeSlot;

    const conflict = await Booking.findOne({
      _id: { $ne: booking._id },
      tableId: nextTableId,
      date: nextDate,
      timeSlot: nextSlot,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });
    if (conflict) {
      return res.status(409).json({ message: 'Selected table already has an active reservation for that slot.' });
    }

    if (tableId) {
      const table = await Table.findById(tableId);
      if (!table) return res.status(404).json({ message: 'Table not found.' });
      booking.tableId = table._id;
      booking.tableNumber = table.tableNumber;
    }
    if (date) booking.date = date;
    if (timeSlot) booking.timeSlot = timeSlot;
    if (guests) booking.guests = Number(guests);
    if (specialRequests !== undefined) booking.specialRequests = specialRequests;

    await booking.save();
    await recalculateQueueWaitTimes();
    emitEvent('booking:updated', { action: 'modified', booking });

    res.json({ message: `Booking ${booking.bookingCode} updated.`, booking });
  } catch (err) {
    res.status(400).json({ message: 'Failed to update booking.', error: err.message });
  }
});

export default router;
