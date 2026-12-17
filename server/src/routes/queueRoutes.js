import express from 'express';
import { QueueEntry } from '../models/QueueEntry.js';
import { Table } from '../models/Table.js';
import { optionalCustomer, requireOwner } from '../middleware/auth.js';
import { predictWaitTime, recalculateQueueWaitTimes } from '../services/aiWaitTime.js';
import { emitEvent } from '../services/socketService.js';

const router = express.Router();

async function generateQueueNumber() {
  const count = await QueueEntry.countDocuments();
  let num = count + 1;
  while (true) {
    const code = `Q-${String(num).padStart(3, '0')}`;
    const exists = await QueueEntry.exists({ queueNumber: code });
    if (!exists) return code;
    num++;
  }
}

function serializeActiveQueue(entries) {
  return entries.map((q, index) => ({
    _id: q._id,
    queueNumber: q.queueNumber,
    customerName: q.customerName,
    partySize: q.partySize,
    status: q.status,
    position: index + 1,
    estimatedWaitMinutes: q.estimatedWaitMinutes,
    assignedTableNumber: q.assignedTableNumber,
    joinedAt: q.createdAt,
  }));
}

router.get('/live', async (req, res) => {
  try {
    const partySize = Number(req.query.partySize) || 2;
    const [activeEntries, prediction] = await Promise.all([
      QueueEntry.find({ status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] } })
        .sort({ createdAt: 1 })
        .lean(),
      predictWaitTime({ partySize }),
    ]);

    res.json({
      queue: serializeActiveQueue(activeEntries),
      prediction,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load live queue.', error: err.message });
  }
});

router.get('/track/:queueNumber', async (req, res) => {
  try {
    const code = req.params.queueNumber.trim().toUpperCase();
    const entry = await QueueEntry.findOne({ queueNumber: code }).lean();
    if (!entry) {
      return res.status(404).json({ message: `Queue ticket ${code} not found.` });
    }

    const activeEntries = await QueueEntry.find({
      status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] },
    })
      .sort({ createdAt: 1 })
      .lean();

    const idx = activeEntries.findIndex((q) => q.queueNumber === code);
    res.json({
      entry: {
        ...entry,
        position: idx !== -1 ? idx + 1 : null,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to track queue ticket.', error: err.message });
  }
});

router.post('/join', optionalCustomer, async (req, res) => {
  try {
    const { customerName, customerPhone, partySize, notes } = req.body;
    if (!customerName || !partySize) {
      return res.status(400).json({ message: 'Name and party size are required to join the queue.' });
    }

    const queueNumber = await generateQueueNumber();
    const activeCount = await QueueEntry.countDocuments({
      status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] },
    });

    const prediction = await predictWaitTime({
      partySize: Number(partySize),
      queuePosition: activeCount + 1,
    });

    const entry = await QueueEntry.create({
      queueNumber,
      userId: req.user?._id || null,
      customerName: customerName.trim(),
      customerPhone: customerPhone?.trim() || '',
      partySize: Number(partySize),
      notes: notes?.trim() || '',
      status: 'Waiting',
      estimatedWaitMinutes: Math.max(3, prediction.estimatedMinutes),
    });

    await recalculateQueueWaitTimes();
    const updated = await QueueEntry.findById(entry._id).lean();
    const activeEntries = await QueueEntry.find({
      status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] },
    })
      .sort({ createdAt: 1 })
      .lean();
    const position = activeEntries.findIndex((q) => String(q._id) === String(entry._id)) + 1;

    emitEvent('queue:updated', { queue: serializeActiveQueue(activeEntries) });
    emitEvent('waittime:updated', {});

    res.status(201).json({
      message: `You're in the queue! Ticket ${entry.queueNumber} at position #${position}.`,
      entry: { ...updated, position },
    });
  } catch (err) {
    res.status(400).json({ message: 'Could not join queue.', error: err.message });
  }
});

router.post('/:id/leave', async (req, res) => {
  try {
    const entry = await QueueEntry.findById(req.params.id);
    if (!entry) return res.status(404).json({ message: 'Queue entry not found.' });

    entry.status = 'Cancelled';
    await entry.save();

    const activeEntries = await recalculateQueueWaitTimes();
    emitEvent('queue:updated', { queue: serializeActiveQueue(activeEntries) });
    emitEvent('waittime:updated', {});

    res.json({ message: `Queue ticket ${entry.queueNumber} cancelled.`, entry });
  } catch (err) {
    res.status(400).json({ message: 'Failed to leave queue.', error: err.message });
  }
});

// Owner queue management
router.get('/admin', requireOwner, async (_req, res) => {
  try {
    const entries = await QueueEntry.find().sort({ createdAt: 1 }).lean();
    const active = entries.filter((e) => ['Waiting', 'Almost Your Turn', 'Your Turn'].includes(e.status));
    const history = entries.filter((e) => ['Served', 'Cancelled'].includes(e.status)).reverse().slice(0, 15);
    const prediction = await predictWaitTime({ partySize: 2 });

    res.json({
      active: active.map((e, idx) => ({ ...e, position: idx + 1 })),
      history,
      prediction,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load queue admin view.', error: err.message });
  }
});

router.post('/admin/call-next', requireOwner, async (req, res) => {
  try {
    const { tableNumber } = req.body || {};
    const nextEntry = await QueueEntry.findOne({
      status: { $in: ['Almost Your Turn', 'Waiting'] },
    }).sort({ createdAt: 1 });

    if (!nextEntry) {
      return res.status(404).json({ message: 'No waiting guests in the queue.' });
    }

    nextEntry.status = 'Your Turn';
    nextEntry.notifiedAt = new Date();
    nextEntry.estimatedWaitMinutes = 0;
    if (tableNumber) {
      nextEntry.assignedTableNumber = Number(tableNumber);
    }
    await nextEntry.save();

    // Promote the subsequent waiting guest to "Almost Your Turn"
    const following = await QueueEntry.findOne({
      _id: { $ne: nextEntry._id },
      status: 'Waiting',
    }).sort({ createdAt: 1 });
    if (following) {
      following.status = 'Almost Your Turn';
      following.notifiedAt = new Date();
      await following.save();
    }

    const activeEntries = await recalculateQueueWaitTimes();
    emitEvent('queue:updated', { queue: serializeActiveQueue(activeEntries) });
    emitEvent('queue:notification', {
      queueNumber: nextEntry.queueNumber,
      customerName: nextEntry.customerName,
      status: 'Your Turn',
      tableNumber: nextEntry.assignedTableNumber,
    });
    emitEvent('waittime:updated', {});

    res.json({
      message: `Called ${nextEntry.queueNumber} (${nextEntry.customerName})!`,
      called: nextEntry,
    });
  } catch (err) {
    res.status(400).json({ message: 'Failed to call next guest.', error: err.message });
  }
});

router.patch('/admin/:id/status', requireOwner, async (req, res) => {
  try {
    const { status, tableNumber } = req.body;
    const allowed = ['Waiting', 'Almost Your Turn', 'Your Turn', 'Served', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid queue status.' });
    }

    const entry = await QueueEntry.findById(req.params.id);
    if (!entry) return res.status(404).json({ message: 'Queue entry not found.' });

    entry.status = status;
    if (tableNumber) entry.assignedTableNumber = Number(tableNumber);
    if (status === 'Almost Your Turn' || status === 'Your Turn') {
      entry.notifiedAt = new Date();
    }
    if (status === 'Served') {
      entry.servedAt = new Date();
      if (tableNumber || entry.assignedTableNumber) {
        const tblNum = Number(tableNumber || entry.assignedTableNumber);
        await Table.findOneAndUpdate(
          { tableNumber: tblNum },
          { status: 'Occupied', currentGuestName: entry.customerName, currentQueueId: entry._id }
        );
        emitEvent('table:updated', {});
      }
    }

    await entry.save();
    const activeEntries = await recalculateQueueWaitTimes();
    emitEvent('queue:updated', { queue: serializeActiveQueue(activeEntries) });
    if (['Almost Your Turn', 'Your Turn'].includes(status)) {
      emitEvent('queue:notification', {
        queueNumber: entry.queueNumber,
        customerName: entry.customerName,
        status,
        tableNumber: entry.assignedTableNumber,
      });
    }
    emitEvent('waittime:updated', {});

    res.json({ message: `Queue ${entry.queueNumber} updated to ${status}.`, entry });
  } catch (err) {
    res.status(400).json({ message: 'Could not update queue status.', error: err.message });
  }
});

router.delete('/admin/:id', requireOwner, async (req, res) => {
  try {
    const deleted = await QueueEntry.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Queue entry not found.' });
    const activeEntries = await recalculateQueueWaitTimes();
    emitEvent('queue:updated', { queue: serializeActiveQueue(activeEntries) });
    emitEvent('waittime:updated', {});
    res.json({ message: `Removed ${deleted.queueNumber} from queue.` });
  } catch (err) {
    res.status(400).json({ message: 'Failed to remove queue entry.', error: err.message });
  }
});

export default router;
