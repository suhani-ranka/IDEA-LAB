import { Table } from '../models/Table.js';
import { QueueEntry } from '../models/QueueEntry.js';
import { Booking } from '../models/Booking.js';
import { RestaurantInfo } from '../models/RestaurantInfo.js';
import { callGemini } from './geminiClient.js';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMinutesFromMidnight(dateObj) {
  return dateObj.getHours() * 60 + dateObj.getMinutes();
}

function parseTimeSlotMinutes(slot) {
  const [h, m] = String(slot || '').split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

/**
 * Predicts waiting time using live database state:
 * - Current queue entries & party sizes
 * - Table availability (Available / Occupied / Reserved)
 * - Upcoming confirmed reservations in the next 75 minutes
 * - Average dining turnover time
 */
export async function predictWaitTime({ partySize = 2, queuePosition = null, includeAiNarrative = false } = {}) {
  const [tables, activeQueue, info] = await Promise.all([
    Table.find().lean(),
    QueueEntry.find({ status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] } })
      .sort({ createdAt: 1 })
      .lean(),
    RestaurantInfo.findOne().lean(),
  ]);

  const today = getTodayDateString();
  const nowMinutes = getMinutesFromMidnight(new Date());
  const todaysBookings = await Booking.find({
    date: today,
    status: { $in: ['Pending', 'Confirmed'] },
  }).lean();

  const upcomingBookingsNextHour = todaysBookings.filter((b) => {
    const slotMin = parseTimeSlotMinutes(b.timeSlot);
    if (slotMin === null) return false;
    const diff = slotMin - nowMinutes;
    return diff >= -15 && diff <= 75;
  });

  const totalTables = Math.max(tables.length, 1);
  const availableTables = tables.filter((t) => t.status === 'Available');
  const occupiedTables = tables.filter((t) => t.status === 'Occupied');
  const reservedTables = tables.filter((t) => t.status === 'Reserved');

  const suitableAvailableTables = availableTables.filter((t) => t.capacity >= partySize);
  const suitableTotalTables = Math.max(
    tables.filter((t) => t.capacity >= partySize).length,
    1
  );

  const avgDiningMinutes = info?.averageDiningMinutes || 42;
  const queueLength = activeQueue.length;
  const totalWaitingGuests = activeQueue.reduce((sum, q) => sum + (q.partySize || 2), 0);

  const effectivePosition = queuePosition !== null ? Math.max(0, queuePosition - 1) : queueLength;

  let estimatedMinutes = 0;

  // Rule + queueing theory estimate
  if (suitableAvailableTables.length > 0 && effectivePosition === 0) {
    // Table ready immediately (or 2 mins to sanitize/prepare if reserved soon)
    estimatedMinutes = upcomingBookingsNextHour.length >= availableTables.length ? 8 : 0;
  } else {
    // Turnover rate: active tables turning over per minute
    const activeSeatedTables = Math.max(occupiedTables.length + reservedTables.length, 1);
    const avgTurnPerTable = avgDiningMinutes / Math.max(suitableTotalTables, 1);
    const partiesAhead = Math.max(effectivePosition, 0);

    // Base wait from queue ahead + table turnover
    let baseWait = (partiesAhead + 1) * Math.max(6, Math.round(avgTurnPerTable * 1.15));

    // Pressure from upcoming reservations holding available capacity
    const reservationPressure = Math.max(0, upcomingBookingsNextHour.length - availableTables.length) * 4;

    // Larger party adjustment (tables >= 5 seats turn slightly slower)
    const partyMultiplier = partySize >= 6 ? 1.3 : partySize >= 4 ? 1.12 : 1.0;

    // Discount if some tables are already available (only waiting for small queue ahead)
    const availabilityRelief = suitableAvailableTables.length * 6;

    estimatedMinutes = Math.round(
      Math.max(4, (baseWait + reservationPressure - availabilityRelief) * partyMultiplier)
    );

    // Cap realistic single-evening estimate
    estimatedMinutes = Math.min(estimatedMinutes, 95);

    if (activeSeatedTables === 0 && partiesAhead === 0) {
      estimatedMinutes = 0;
    }
  }

  const minRange = Math.max(0, estimatedMinutes - 4);
  const maxRange = estimatedMinutes === 0 ? 5 : estimatedMinutes + 5;
  const rangeText =
    estimatedMinutes === 0
      ? 'Immediate seating (0–5 mins)'
      : `${minRange}–${maxRange} mins`;

  const confidence =
    occupiedTables.length + queueLength > 0 ? 'High (Live Telemetry)' : 'Optimal';

  let insight = '';
  let engine = 'rule-based';

  if (estimatedMinutes === 0) {
    insight = `${suitableAvailableTables.length} suitable table(s) are currently open for a party of ${partySize}. Walk right in or reserve instantly.`;
  } else {
    insight = `Based on ${queueLength} waiting ${queueLength === 1 ? 'party' : 'parties'} (${totalWaitingGuests} guests), ${occupiedTables.length}/${totalTables} occupied tables, and ${upcomingBookingsNextHour.length} upcoming reservation(s) within the next hour.`;
  }

  if (includeAiNarrative) {
    const aiText = await callGemini(
      `Give a crisp 1-sentence friendly restaurant wait-time insight for a customer (party of ${partySize}).
Data: estimatedMinutes=${estimatedMinutes}, queueLength=${queueLength}, availableTables=${availableTables.length}, occupiedTables=${occupiedTables.length}, upcomingReservationsNextHour=${upcomingBookingsNextHour.length}, avgDiningMinutes=${avgDiningMinutes}.`,
      { temperature: 0.3 }
    );
    if (aiText) {
      insight = aiText.trim();
      engine = 'gemini';
    }
  }

  return {
    estimatedMinutes,
    rangeText,
    confidence,
    insight,
    engine,
    breakdown: {
      queueLength,
      totalWaitingGuests,
      totalTables,
      availableTables: availableTables.length,
      suitableAvailableTables: suitableAvailableTables.length,
      occupiedTables: occupiedTables.length,
      reservedTables: reservedTables.length,
      upcomingBookingsNextHour: upcomingBookingsNextHour.length,
      avgDiningMinutes,
    },
  };
}

/**
 * Dynamically recalculates estimatedWaitMinutes for every active queue entry.
 */
export async function recalculateQueueWaitTimes() {
  const activeEntries = await QueueEntry.find({
    status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] },
  }).sort({ createdAt: 1 });

  if (activeEntries.length === 0) return [];

  for (let i = 0; i < activeEntries.length; i++) {
    const entry = activeEntries[i];
    if (entry.status === 'Your Turn') {
      entry.estimatedWaitMinutes = 0;
    } else if (entry.status === 'Almost Your Turn') {
      entry.estimatedWaitMinutes = Math.min(5, Math.max(2, (i + 1) * 3));
    } else {
      const prediction = await predictWaitTime({
        partySize: entry.partySize,
        queuePosition: i + 1,
      });
      entry.estimatedWaitMinutes = Math.max(3, prediction.estimatedMinutes);
    }
    await entry.save();
  }

  return activeEntries;
}
