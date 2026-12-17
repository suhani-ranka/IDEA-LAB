import express from 'express';
import { Feedback } from '../models/Feedback.js';
import { optionalCustomer, requireOwner } from '../middleware/auth.js';
import { analyzeFeedbackEntry, generateOwnerInsights } from '../services/aiFeedbackAnalyser.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 12;
    const reviews = await Feedback.find().sort({ createdAt: -1 }).limit(limit).lean();
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load reviews.', error: err.message });
  }
});

router.post('/', optionalCustomer, async (req, res) => {
  try {
    const { customerName, rating, comment, visitType } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ message: 'Rating and comment are required.' });
    }

    const name = customerName?.trim() || req.user?.name || 'DINEZY Guest';
    const numRating = Math.min(5, Math.max(1, Number(rating)));
    const aiAnalysis = await analyzeFeedbackEntry({
      rating: numRating,
      comment: comment.trim(),
      visitType: visitType || 'Dine-In',
    });

    const feedback = await Feedback.create({
      userId: req.user?._id || null,
      customerName: name,
      rating: numRating,
      comment: comment.trim(),
      visitType: visitType || 'Dine-In',
      aiAnalysis,
    });

    res.status(201).json({
      message: 'Thank you for sharing your dining feedback!',
      feedback,
    });
  } catch (err) {
    res.status(400).json({ message: 'Could not submit feedback.', error: err.message });
  }
});

router.get('/admin/analysis', requireOwner, async (_req, res) => {
  try {
    const allFeedback = await Feedback.find().sort({ createdAt: -1 }).lean();
    const insights = await generateOwnerInsights(allFeedback);
    res.json({
      feedback: allFeedback,
      insights,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate feedback analysis.', error: err.message });
  }
});

router.post('/admin/reanalyze', requireOwner, async (_req, res) => {
  try {
    const entries = await Feedback.find();
    for (const fb of entries) {
      fb.aiAnalysis = await analyzeFeedbackEntry({
        rating: fb.rating,
        comment: fb.comment,
        visitType: fb.visitType,
      });
      await fb.save();
    }
    const insights = await generateOwnerInsights(entries);
    res.json({ message: `Re-analyzed ${entries.length} reviews.`, feedback: entries, insights });
  } catch (err) {
    res.status(500).json({ message: 'Failed to re-analyze feedback.', error: err.message });
  }
});

export default router;
