import express from 'express';
import { Table } from '../models/Table.js';
import { QrMapping } from '../models/QrMapping.js';
import { MenuItem } from '../models/MenuItem.js';
import { RestaurantInfo } from '../models/RestaurantInfo.js';
import { optionalCustomer, requireOwner } from '../middleware/auth.js';
import { generateTableQr, resolveClientBaseUrl } from '../services/qrService.js';
import { getRecommendations } from '../services/aiRecommendation.js';
import { predictWaitTime } from '../services/aiWaitTime.js';

const router = express.Router();

/**
 * Public QR resolution endpoint: opens digital menu without login,
 * identifies the scanned table, records scan analytics, and returns personalized recommendations.
 */
router.get('/resolve/:tableIdentifier', optionalCustomer, async (req, res) => {
  try {
    const raw = req.params.tableIdentifier.trim();
    const numeric = Number(raw.replace(/^table-/i, ''));

    const table = await Table.findOne(
      Number.isNaN(numeric) ? { label: raw } : { tableNumber: numeric }
    ).lean();

    if (!table) {
      return res.status(404).json({ message: `Table "${raw}" was not found.` });
    }

    await QrMapping.findOneAndUpdate(
      { tableId: table._id },
      { $inc: { scanCount: 1 }, $set: { lastScannedAt: new Date() } }
    );

    const [menuItems, recResult, info, waitPrediction] = await Promise.all([
      MenuItem.find({ isAvailable: true }).sort({ category: 1, isPopular: -1 }).lean(),
      getRecommendations({ user: req.user, limit: 4 }),
      RestaurantInfo.findOne().lean(),
      predictWaitTime({ partySize: table.capacity }),
    ]);

    res.json({
      table,
      restaurant: info,
      menuItems,
      recommendations: recResult.items,
      recommendationSummary: recResult.summary,
      liveWait: waitPrediction,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load QR Smart Menu.', error: err.message });
  }
});

// Owner QR code management
router.get('/admin', requireOwner, async (req, res) => {
  try {
    const baseUrl = resolveClientBaseUrl(req);
    const tables = await Table.find().sort({ tableNumber: 1 }).lean();
    const existing = await QrMapping.find().lean();
    const existingMap = new Map(existing.map((m) => [String(m.tableId), m]));

    const results = [];
    for (const table of tables) {
      let mapping = existingMap.get(String(table._id));
      if (!mapping) {
        mapping = await generateTableQr(table, baseUrl);
      }
      results.push({
        table,
        qr: mapping,
      });
    }

    res.json({ qrTables: results, baseUrl });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load QR mappings.', error: err.message });
  }
});

router.post('/admin/generate/:tableId', requireOwner, async (req, res) => {
  try {
    const table = await Table.findById(req.params.tableId);
    if (!table) return res.status(404).json({ message: 'Table not found.' });

    const baseUrl = req.body?.baseUrl || resolveClientBaseUrl(req);
    const mapping = await generateTableQr(table, baseUrl);
    res.json({ message: `QR Code generated for Table #${table.tableNumber}.`, qr: mapping, table });
  } catch (err) {
    res.status(400).json({ message: 'Failed to generate QR code.', error: err.message });
  }
});

router.post('/admin/generate-all', requireOwner, async (req, res) => {
  try {
    const baseUrl = req.body?.baseUrl || resolveClientBaseUrl(req);
    const tables = await Table.find().sort({ tableNumber: 1 });
    const results = [];
    for (const table of tables) {
      const qr = await generateTableQr(table, baseUrl);
      results.push({ table, qr });
    }
    res.json({ message: `Regenerated ${results.length} QR codes for ${baseUrl}.`, qrTables: results });
  } catch (err) {
    res.status(400).json({ message: 'Failed to generate QR codes.', error: err.message });
  }
});

export default router;
