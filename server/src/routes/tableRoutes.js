import express from 'express';
import { Table } from '../models/Table.js';
import { Booking } from '../models/Booking.js';
import { QrMapping } from '../models/QrMapping.js';
import { requireOwner } from '../middleware/auth.js';
import { generateTableQr, resolveClientBaseUrl } from '../services/qrService.js';
import { recalculateQueueWaitTimes } from '../services/aiWaitTime.js';
import { emitEvent } from '../services/socketService.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 }).lean();
    res.json({ tables });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load tables.', error: err.message });
  }
});

/**
 * Checks real-time table availability for a specific date, timeSlot, and party size.
 * Prevents double booking by inspecting existing Pending/Confirmed/Seated reservations.
 */
router.get('/availability', async (req, res) => {
  try {
    const { date, timeSlot, guests = 2 } = req.query;
    const guestCount = Number(guests) || 2;
    const tables = await Table.find().sort({ tableNumber: 1 }).lean();

    let bookedTableIds = new Set();
    if (date && timeSlot) {
      const conflicts = await Booking.find({
        date,
        timeSlot,
        status: { $in: ['Pending', 'Confirmed', 'Seated'] },
      }).lean();
      bookedTableIds = new Set(conflicts.map((c) => String(c.tableId)));
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const enriched = tables.map((t) => {
      const hasSlotConflict = bookedTableIds.has(String(t._id));
      const fitsParty = t.capacity >= guestCount;
      // If checking today and table is currently occupied, note live floor status
      const isOccupiedNow = date === todayStr && t.status === 'Occupied';
      const isAvailableForSlot = fitsParty && !hasSlotConflict;

      let unavailableReason = '';
      if (!fitsParty) unavailableReason = `Seats up to ${t.capacity}`;
      else if (hasSlotConflict) unavailableReason = 'Already booked for this slot';
      else if (isOccupiedNow) unavailableReason = 'Currently occupied (check slot timing)';

      return {
        ...t,
        fitsParty,
        hasSlotConflict,
        isAvailableForSlot,
        unavailableReason,
      };
    });

    res.json({
      tables: enriched,
      availableCount: enriched.filter((t) => t.isAvailableForSlot).length,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to check table availability.', error: err.message });
  }
});

router.post('/', requireOwner, async (req, res) => {
  try {
    const { tableNumber, label, capacity, section } = req.body;
    if (!tableNumber || !capacity) {
      return res.status(400).json({ message: 'Table number and capacity are required.' });
    }
    const existing = await Table.findOne({ tableNumber: Number(tableNumber) });
    if (existing) {
      return res.status(409).json({ message: `Table #${tableNumber} already exists.` });
    }

    const table = await Table.create({
      tableNumber: Number(tableNumber),
      label: label?.trim() || `T${tableNumber}`,
      capacity: Number(capacity),
      section: section || 'Indoor Lounge',
      status: 'Available',
    });

    await generateTableQr(table, resolveClientBaseUrl(req));
    await recalculateQueueWaitTimes();
    emitEvent('table:updated', { action: 'created', table });
    emitEvent('waittime:updated', {});

    res.status(201).json({ message: `Table #${table.tableNumber} created.`, table });
  } catch (err) {
    res.status(400).json({ message: 'Could not create table.', error: err.message });
  }
});

router.put('/:id', requireOwner, async (req, res) => {
  try {
    const { tableNumber, label, capacity, section, status, currentGuestName } = req.body;
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found.' });

    if (tableNumber !== undefined) table.tableNumber = Number(tableNumber);
    if (label !== undefined) table.label = label.trim();
    if (capacity !== undefined) table.capacity = Number(capacity);
    if (section !== undefined) table.section = section;
    if (status !== undefined) {
      table.status = status;
      if (status === 'Available') {
        table.currentGuestName = '';
        table.currentBookingId = null;
        table.currentQueueId = null;
      }
    }
    if (currentGuestName !== undefined) table.currentGuestName = currentGuestName.trim();

    await table.save();
    await recalculateQueueWaitTimes();
    emitEvent('table:updated', { action: 'updated', table });
    emitEvent('queue:updated', {});
    emitEvent('waittime:updated', {});

    res.json({ message: `Table #${table.tableNumber} updated.`, table });
  } catch (err) {
    res.status(400).json({ message: 'Could not update table.', error: err.message });
  }
});

router.post('/:id/assign', requireOwner, async (req, res) => {
  try {
    const { guestName, bookingId } = req.body;
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found.' });

    table.status = 'Occupied';
    table.currentGuestName = guestName?.trim() || 'Walk-In Guest';
    if (bookingId) {
      table.currentBookingId = bookingId;
      await Booking.findByIdAndUpdate(bookingId, { status: 'Seated', tableId: table._id, tableNumber: table.tableNumber });
    }
    await table.save();
    await recalculateQueueWaitTimes();

    emitEvent('table:updated', { action: 'assigned', table });
    emitEvent('booking:updated', {});
    emitEvent('queue:updated', {});
    emitEvent('waittime:updated', {});

    res.json({ message: `Assigned ${table.currentGuestName} to Table #${table.tableNumber}.`, table });
  } catch (err) {
    res.status(400).json({ message: 'Failed to assign table.', error: err.message });
  }
});

router.post('/:id/release', requireOwner, async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found.' });

    if (table.currentBookingId) {
      await Booking.findByIdAndUpdate(table.currentBookingId, { status: 'Completed' });
    }

    table.status = 'Available';
    table.currentGuestName = '';
    table.currentBookingId = null;
    table.currentQueueId = null;
    await table.save();

    await recalculateQueueWaitTimes();
    emitEvent('table:updated', { action: 'released', table });
    emitEvent('booking:updated', {});
    emitEvent('queue:updated', {});
    emitEvent('waittime:updated', {});

    res.json({ message: `Table #${table.tableNumber} is now Available.`, table });
  } catch (err) {
    res.status(400).json({ message: 'Failed to release table.', error: err.message });
  }
});

router.delete('/:id', requireOwner, async (req, res) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found.' });
    await QrMapping.deleteOne({ tableId: table._id });
    await recalculateQueueWaitTimes();
    emitEvent('table:updated', { action: 'deleted', id: req.params.id });
    res.json({ message: `Table #${table.tableNumber} deleted.` });
  } catch (err) {
    res.status(400).json({ message: 'Failed to delete table.', error: err.message });
  }
});

export default router;
