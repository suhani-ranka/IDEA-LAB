import express from 'express';
import { RestaurantInfo } from '../models/RestaurantInfo.js';
import { Feedback } from '../models/Feedback.js';
import { MenuItem } from '../models/MenuItem.js';
import { predictWaitTime } from '../services/aiWaitTime.js';

const router = express.Router();

router.get('/info', async (_req, res) => {
  try {
    const [info, waitPrediction, feedbackAgg, menuCount] = await Promise.all([
      RestaurantInfo.findOne().lean(),
      predictWaitTime({ partySize: 2 }),
      Feedback.aggregate([
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
      MenuItem.countDocuments({ isAvailable: true }),
    ]);

    const ratingStats = feedbackAgg[0] || { avgRating: 4.8, totalReviews: 0 };

    res.json({
      restaurant: info,
      liveWait: waitPrediction,
      ratingStats: {
        avgRating: Number((ratingStats.avgRating || 4.8).toFixed(1)),
        totalReviews: ratingStats.totalReviews,
      },
      availableDishCount: menuCount,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch restaurant info.', error: err.message });
  }
});

export default router;
