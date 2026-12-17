import express from 'express';
import { optionalCustomer } from '../middleware/auth.js';
import { predictWaitTime } from '../services/aiWaitTime.js';
import { getRecommendations } from '../services/aiRecommendation.js';
import { handleDiningAssistantQuery } from '../services/aiDiningAssistant.js';

const router = express.Router();

router.get('/wait-time', async (req, res) => {
  try {
    const partySize = Number(req.query.partySize) || 2;
    const includeAiNarrative = req.query.narrative === 'true';
    const result = await predictWaitTime({ partySize, includeAiNarrative });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Failed to predict wait time.', error: err.message });
  }
});

router.get('/recommendations', optionalCustomer, async (req, res) => {
  try {
    const {
      dietary = 'Any',
      maxPrice,
      spiceLevel,
      category = 'All',
      seedDishId,
      mood = '',
      limit = 8,
      useAi = 'false',
    } = req.query;

    const result = await getRecommendations({
      user: req.user,
      dietary,
      maxPrice: maxPrice ? Number(maxPrice) : null,
      spiceLevel: spiceLevel || null,
      category,
      seedDishId: seedDishId || null,
      mood,
      limit: Number(limit) || 8,
      useAi: useAi === 'true',
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate recommendations.', error: err.message });
  }
});

router.post('/assistant', optionalCustomer, async (req, res) => {
  try {
    const { message, tableNumber } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Please enter a question for the DINEZY AI Assistant.' });
    }

    const response = await handleDiningAssistantQuery({
      message,
      user: req.user,
      tableNumber: tableNumber || null,
    });
    res.json(response);
  } catch (err) {
    res.status(500).json({ message: 'AI Assistant could not respond right now.', error: err.message });
  }
});

export default router;
