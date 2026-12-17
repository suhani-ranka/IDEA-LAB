import { MenuItem } from '../models/MenuItem.js';
import { RestaurantInfo } from '../models/RestaurantInfo.js';
import { QueueEntry } from '../models/QueueEntry.js';
import { Booking } from '../models/Booking.js';
import { predictWaitTime } from './aiWaitTime.js';
import { callGemini } from './geminiClient.js';

/**
 * Interactive AI Smart Dining Assistant strictly grounded in live DINEZY database records.
 */
export async function handleDiningAssistantQuery({ message = '', user = null, tableNumber = null }) {
  const query = String(message || '').trim();
  const lower = query.toLowerCase();

  const [menuItems, info, waitPrediction, activeQueue] = await Promise.all([
    MenuItem.find({ isAvailable: true }).sort({ orderCount: -1 }).lean(),
    RestaurantInfo.findOne().lean(),
    predictWaitTime({ partySize: 2 }),
    QueueEntry.find({ status: { $in: ['Waiting', 'Almost Your Turn', 'Your Turn'] } })
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  let userQueue = null;
  let userBookings = [];
  if (user) {
    userQueue = activeQueue.find((q) => String(q.userId) === String(user._id)) || null;
    userBookings = await Booking.find({
      userId: user._id,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    })
      .sort({ date: 1 })
      .limit(3)
      .lean();
  }

  // Check if user mentioned a specific queue number like Q-001
  const qMatch = query.match(/Q-\d+/i);
  if (qMatch) {
    const code = qMatch[0].toUpperCase();
    const idx = activeQueue.findIndex((q) => q.queueNumber === code);
    if (idx !== -1) {
      userQueue = { ...activeQueue[idx], position: idx + 1 };
    }
  }

  // Try Gemini first when API key is configured, strictly grounded in live menu/restaurant JSON
  const compactMenu = menuItems.map((m) => ({
    id: String(m._id),
    name: m.name,
    category: m.category,
    price: m.price,
    isVeg: m.isVeg,
    spiceLevel: m.spiceLevel,
    isPopular: m.isPopular,
    isChefSpecial: m.isChefSpecial,
    description: m.description,
  }));

  const contextObj = {
    restaurant: {
      name: info?.name || 'DINEZY Kitchen & Dining',
      openingHours: info?.openingHours || [],
      address: info?.address || '',
      phone: info?.phone || '',
    },
    liveWaitTime: {
      estimatedMinutes: waitPrediction.estimatedMinutes,
      rangeText: waitPrediction.rangeText,
      availableTables: waitPrediction.breakdown.availableTables,
      queueLength: waitPrediction.breakdown.queueLength,
    },
    tableContext: tableNumber ? `Guest is scanning QR menu at Table #${tableNumber}` : 'Online guest',
    guestQueue: userQueue
      ? { queueNumber: userQueue.queueNumber, status: userQueue.status, waitMinutes: userQueue.estimatedWaitMinutes }
      : null,
    availableMenu: compactMenu,
  };

  const aiRaw = await callGemini(
    `Guest Question: "${query}"

Live Restaurant Data (ONLY cite dishes, exact ₹ prices, hours, and wait times from this JSON; never invent items):
${JSON.stringify(contextObj)}

Return JSON:
{
  "reply": "friendly, helpful response in 2-4 concise sentences using ₹ for prices",
  "dishNames": ["exact dish name from availableMenu if recommending any"]
}`,
    {
      systemInstruction:
        'You are DINEZY AI Smart Dining Assistant for a single restaurant. Be warm, concise, accurate, and strictly grounded in the provided JSON data.',
      jsonMode: true,
      temperature: 0.35,
    }
  );

  if (aiRaw) {
    try {
      const parsed = JSON.parse(aiRaw);
      const matchedDishes = (parsed.dishNames || [])
        .map((n) => menuItems.find((m) => m.name.toLowerCase() === String(n).toLowerCase()))
        .filter(Boolean)
        .slice(0, 4);

      if (parsed.reply) {
        return {
          reply: parsed.reply,
          recommendedDishes: matchedDishes,
          quickActions: inferQuickActions(lower),
          engine: 'gemini',
        };
      }
    } catch {
      // Fallback to rule-based engine
    }
  }

  // Deterministic Rule-Based Engine grounded strictly in live DB data
  let reply = '';
  let recommendedDishes = [];
  const quickActions = inferQuickActions(lower);

  const priceMatch = lower.match(/(?:under|below|less than|within|max|₹|rs\.?)\s*(\d{2,4})/);
  const maxBudget = priceMatch ? Number(priceMatch[1]) : null;
  const wantsVeg = /\b(veg|vegetarian|meatless|plant)\b/.test(lower) && !/\bnon[-\s]?veg/.test(lower);
  const wantsNonVeg = /\b(non[-\s]?veg|chicken|mutton|fish|prawn|lamb)\b/.test(lower);

  if (/(wait|waiting|long|queue time|how long|delay)/.test(lower)) {
    const { availableTables, queueLength } = waitPrediction.breakdown;
    reply =
      waitPrediction.estimatedMinutes === 0
        ? `Great news! We currently have ${availableTables} table(s) available with ${queueLength} parties in the queue, so you can be seated immediately (0–5 mins).`
        : `Our live AI estimate for waiting time right now is ${waitPrediction.rangeText}. There ${queueLength === 1 ? 'is 1 party' : `are ${queueLength} parties`} currently in queue and ${availableTables} open table(s).`;
    if (userQueue) {
      reply += ` Your ticket ${userQueue.queueNumber} is "${userQueue.status}" (~${userQueue.estimatedWaitMinutes} mins).`;
    }
  } else if (/(queue position|check.*queue|my queue|join queue|q-\d+)/.test(lower)) {
    if (userQueue) {
      const idx = activeQueue.findIndex((q) => q.queueNumber === userQueue.queueNumber);
      reply = `Your queue ticket ${userQueue.queueNumber} is currently at position #${idx + 1} with status "${userQueue.status}" and an estimated wait of ~${userQueue.estimatedWaitMinutes} minutes.`;
    } else {
      reply = `You can check or join the Live Queue anytime on our Live Queue page — enter your name or queue number (like Q-001) to view real-time position and AI wait predictions. Currently there are ${waitPrediction.breakdown.queueLength} parties waiting.`;
    }
  } else if (/(book|reserve|reservation|table)/.test(lower) && !/(qr)/.test(lower)) {
    reply = `Reserving a table at DINEZY takes seconds! Head to "Book a Table", choose your date, preferred time slot (${(info?.timeSlots || ['19:30', '20:30']).slice(0, 4).join(', ')}), and guest count to pick an available table and get an instant booking ID.`;
    if (userBookings.length > 0) {
      reply += ` You also have an active reservation (${userBookings[0].bookingCode}) on ${userBookings[0].date} at ${userBookings[0].timeSlot}.`;
    }
  } else if (/(qr|scan|scanner)/.test(lower)) {
    reply = tableNumber
      ? `You're currently viewing the QR Smart Menu linked directly to Table #${tableNumber}! Browse live availability, get personalized AI dish suggestions, or book another visit anytime.`
      : `Each table at DINEZY has a unique QR code. Simply scan it with your phone camera to open our live digital menu instantly—no login required—with your table number automatically detected.`;
  } else if (/(hours|open|timing|time|address|location|phone|contact)/.test(lower)) {
    const hrs = (info?.openingHours || []).map((h) => `${h.day}: ${h.hours}`).join(' | ');
    reply = `We're located at ${info?.address || 'Indiranagar, Bengaluru'}. Opening hours: ${hrs}. Call us at ${info?.phone || '+91 80 4128 7790'}.`;
  } else if (maxBudget !== null) {
    let pool = menuItems.filter((m) => m.price <= maxBudget);
    if (wantsVeg) pool = pool.filter((m) => m.isVeg);
    if (wantsNonVeg) pool = pool.filter((m) => !m.isVeg);
    recommendedDishes = pool.slice(0, 3);
    if (recommendedDishes.length > 0) {
      const list = recommendedDishes.map((d) => `${d.name} (₹${d.price})`).join(', ');
      reply = `Here are top ${wantsVeg ? 'vegetarian ' : ''}dishes from our live menu under ₹${maxBudget}: ${list}.`;
    } else {
      const cheapest = [...menuItems].sort((a, b) => a.price - b.price).slice(0, 2);
      recommendedDishes = cheapest;
      reply = `We don't currently have an available item under ₹${maxBudget}, but our most budget-friendly options are ${cheapest.map((d) => `${d.name} (₹${d.price})`).join(' and ')}.`;
    }
  } else if (/(dessert|sweet|cake|tart|chocolate|ice cream)/.test(lower)) {
    recommendedDishes = menuItems.filter((m) => m.category === 'Desserts').slice(0, 3);
    reply = recommendedDishes.length
      ? `For dessert, I recommend ${recommendedDishes.map((d) => `${d.name} (₹${d.price})`).join(' or ')} — crafted fresh by our pastry kitchen.`
      : 'All our desserts are currently sold out for the evening.';
  } else if (/(drink|beverage|mocktail|coffee|chai|cocktail|juice)/.test(lower)) {
    recommendedDishes = menuItems.filter((m) => m.category === 'Beverages').slice(0, 3);
    reply = recommendedDishes.length
      ? `Refresh yourself with ${recommendedDishes.map((d) => `${d.name} (₹${d.price})`).join(' or ')}.`
      : 'Ask your server for today’s fresh seasonal infusions.';
  } else if (/(starter|appetizer|snack|small plate)/.test(lower)) {
    let pool = menuItems.filter((m) => m.category === 'Starters');
    if (wantsVeg) pool = pool.filter((m) => m.isVeg);
    recommendedDishes = pool.slice(0, 3);
    reply = `Our standout starters right now are ${recommendedDishes.map((d) => `${d.name} (₹${d.price})`).join(', ')}.`;
  } else if (wantsVeg) {
    recommendedDishes = menuItems.filter((m) => m.isVeg).slice(0, 3);
    const totalVeg = menuItems.filter((m) => m.isVeg).length;
    reply = `Yes! We have ${totalVeg} delicious vegetarian dishes available today. Top picks include ${recommendedDishes.map((d) => `${d.name} (₹${d.price})`).join(', ')}.`;
  } else if (/(popular|best|famous|top|must try|recommend|order today|suggest)/.test(lower)) {
    let pool = menuItems.filter((m) => m.isPopular || m.isChefSpecial);
    if (wantsNonVeg) pool = pool.filter((m) => !m.isVeg);
    if (pool.length === 0) pool = menuItems;
    recommendedDishes = pool.slice(0, 3);
    reply = `Today's most popular DINEZY favorites are ${recommendedDishes.map((d) => `${d.name} (₹${d.price})`).join(', ')}. Would you like vegetarian-only picks or something within a specific budget?`;
  } else {
    recommendedDishes = menuItems.slice(0, 3);
    reply = `Welcome to ${info?.name || 'DINEZY'}! I can help you explore our ${menuItems.length} live dishes, find vegetarian or budget picks (e.g., "under ₹300"), check our ${waitPrediction.rangeText} wait time, or guide you through table booking & QR menus.`;
  }

  return {
    reply,
    recommendedDishes,
    quickActions,
    engine: 'rule-based',
  };
}

function inferQuickActions(lower) {
  const actions = [];
  if (/(book|reserve|table)/.test(lower)) actions.push({ label: 'Book a Table', to: '/book' });
  if (/(wait|queue)/.test(lower)) actions.push({ label: 'Live Queue', to: '/queue' });
  if (/(recommend|order|veg|dessert|under)/.test(lower)) actions.push({ label: 'Explore Menu', to: '/menu' });
  if (actions.length === 0) {
    actions.push({ label: 'Browse Menu', to: '/menu' }, { label: 'Book a Table', to: '/book' });
  }
  return actions;
}
