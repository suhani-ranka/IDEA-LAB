import { callGemini } from './geminiClient.js';

const CATEGORIES = ['Food Quality', 'Service', 'Pricing', 'Ambience', 'Overall Experience'];

const CATEGORY_KEYWORDS = {
  'Food Quality': ['food', 'dish', 'taste', 'flavor', 'biryani', 'paneer', 'curry', 'naan', 'dessert', 'spicy', 'cold', 'fresh', 'delicious', 'overcooked', 'salty', 'portion', 'menu', 'drink', 'mocktail'],
  Service: ['service', 'staff', 'waiter', 'server', 'wait', 'slow', 'fast', 'friendly', 'polite', 'rude', 'queue', 'booking', 'reservation', 'table', 'attentive', 'delay'],
  Pricing: ['price', 'pricing', 'expensive', 'cheap', 'value', 'cost', 'worth', 'overpriced', 'bill', 'budget', 'affordable'],
  Ambience: ['ambience', 'ambiance', 'decor', 'music', 'lighting', 'terracotta', 'vibe', 'clean', 'noisy', 'loud', 'cozy', 'seat', 'patio', 'interior'],
  'Overall Experience': ['experience', 'dinezy', 'overall', 'visit', 'recommend', 'again', 'love', 'awesome', 'terrible', 'disappointing'],
};

const POSITIVE_WORDS = [
  'amazing', 'delicious', 'tasty', 'excellent', 'great', 'love', 'loved', 'friendly', 'attentive',
  'warm', 'cozy', 'seamless', 'quick', 'fresh', 'perfect', 'best', 'worth', 'smooth', 'wonderful',
  'fantastic', 'superb', 'clean', 'beautiful', 'impressed', 'enjoyed', 'good', 'nice',
];

const NEGATIVE_WORDS = [
  'slow', 'cold', 'late', 'wait', 'waiting', 'rude', 'expensive', 'overpriced', 'bad', 'poor',
  'worst', 'noisy', 'loud', 'salty', 'bland', 'stale', 'disappointed', 'disappointing', 'dirty',
  'delay', 'delayed', 'small', 'unhelpful', 'forgot', 'missing', 'mediocre', 'average',
];

/**
 * Rule-based aspect & sentiment analyzer (instant fallback when Gemini is unavailable).
 */
function ruleBasedAnalyze({ rating, comment }) {
  const lower = (comment || '').toLowerCase();

  let posCount = 0;
  let negCount = 0;
  const highlights = [];
  const complaints = [];

  for (const w of POSITIVE_WORDS) {
    if (lower.includes(w)) {
      posCount++;
      if (highlights.length < 3) highlights.push(w);
    }
  }
  for (const w of NEGATIVE_WORDS) {
    if (lower.includes(w)) {
      negCount++;
      if (complaints.length < 3) complaints.push(w);
    }
  }

  // Combine rating + text polarity
  const textPolarity = posCount - negCount;
  const ratingPolarity = rating >= 4 ? 1.5 : rating === 3 ? 0 : -1.5;
  const combined = ratingPolarity + textPolarity * 0.6;

  let sentiment = 'Neutral';
  if (combined >= 0.8) sentiment = 'Positive';
  else if (combined <= -0.5) sentiment = 'Negative';

  const sentimentScore = Math.max(-1, Math.min(1, Number((combined / 3).toFixed(2))));

  const matchedCategories = [];
  for (const cat of CATEGORIES) {
    const kws = CATEGORY_KEYWORDS[cat];
    if (kws.some((kw) => lower.includes(kw))) {
      matchedCategories.push(cat);
    }
  }
  if (matchedCategories.length === 0) {
    matchedCategories.push('Overall Experience');
  }

  const primaryCategory = matchedCategories[0];

  // Extract concise complaint phrases from sentences containing negative words
  const sentences = (comment || '').split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const complaintPhrases = sentences
    .filter((s) => NEGATIVE_WORDS.some((nw) => s.toLowerCase().includes(nw)))
    .slice(0, 2);

  const highlightPhrases = sentences
    .filter((s) => POSITIVE_WORDS.some((pw) => s.toLowerCase().includes(pw)))
    .slice(0, 2);

  let suggestion = 'Continue maintaining current quality standards and monitor guest pulse.';
  if (sentiment === 'Negative' || complaintPhrases.length > 0) {
    if (matchedCategories.includes('Service')) {
      suggestion = 'Review table turnover & peak-hour staffing to reduce wait times and speed up service.';
    } else if (matchedCategories.includes('Food Quality')) {
      suggestion = 'Audit kitchen pass temperature and seasoning consistency for flagged dishes.';
    } else if (matchedCategories.includes('Pricing')) {
      suggestion = 'Introduce value combo pairings or highlight portion sizes on the digital menu.';
    } else if (matchedCategories.includes('Ambience')) {
      suggestion = 'Adjust acoustic/lighting balance during peak dinner slots for guest comfort.';
    }
  }

  return {
    sentiment,
    sentimentScore,
    categories: matchedCategories,
    primaryCategory,
    complaints: complaintPhrases.length ? complaintPhrases : sentiment === 'Negative' ? [comment.slice(0, 80)] : [],
    highlights: highlightPhrases.length ? highlightPhrases : sentiment === 'Positive' ? [comment.slice(0, 80)] : [],
    suggestion,
    engine: 'rule-based',
  };
}

export async function analyzeFeedbackEntry({ rating, comment, visitType = 'Dine-In' }) {
  const prompt = `Analyze this restaurant customer review and return strict JSON:
{
  "sentiment": "Positive" | "Neutral" | "Negative",
  "sentimentScore": number between -1 and 1,
  "categories": array choosing from ["Food Quality", "Service", "Pricing", "Ambience", "Overall Experience"],
  "primaryCategory": one of those 5 categories,
  "complaints": array of short strings (empty if none),
  "highlights": array of short strings,
  "suggestion": concise actionable suggestion for the restaurant owner
}
Review: Rating ${rating}/5, Visit Type: ${visitType}, Comment: "${comment}"`;

  const aiRaw = await callGemini(prompt, { jsonMode: true, temperature: 0.2 });
  if (aiRaw) {
    try {
      const parsed = JSON.parse(aiRaw);
      const validCategories = (parsed.categories || []).filter((c) => CATEGORIES.includes(c));
      return {
        sentiment: ['Positive', 'Neutral', 'Negative'].includes(parsed.sentiment)
          ? parsed.sentiment
          : rating >= 4
            ? 'Positive'
            : rating <= 2
              ? 'Negative'
              : 'Neutral',
        sentimentScore: Number(parsed.sentimentScore) || 0,
        categories: validCategories.length ? validCategories : ['Overall Experience'],
        primaryCategory: CATEGORIES.includes(parsed.primaryCategory)
          ? parsed.primaryCategory
          : validCategories[0] || 'Overall Experience',
        complaints: Array.isArray(parsed.complaints) ? parsed.complaints.slice(0, 3) : [],
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights.slice(0, 3) : [],
        suggestion: parsed.suggestion || 'Keep tracking guest feedback.',
        engine: 'gemini',
      };
    } catch {
      // Fall back to rule-based
    }
  }

  return ruleBasedAnalyze({ rating, comment });
}

export async function generateOwnerInsights(feedbackList) {
  const total = feedbackList.length;
  if (total === 0) {
    return {
      totalReviews: 0,
      averageRating: 0,
      sentimentCounts: { Positive: 0, Neutral: 0, Negative: 0 },
      categoryStats: CATEGORIES.map((c) => ({ category: c, count: 0, avgRating: 0, negativeCount: 0 })),
      frequentComplaints: [],
      overallSummary: 'No customer feedback collected yet.',
      actionableSuggestions: ['Encourage guests to scan the feedback prompt after dining.'],
      engine: 'rule-based',
    };
  }

  const sentimentCounts = { Positive: 0, Neutral: 0, Negative: 0 };
  const categoryMap = {};
  for (const c of CATEGORIES) {
    categoryMap[c] = { category: c, count: 0, totalRating: 0, negativeCount: 0 };
  }

  const allComplaints = [];
  let ratingSum = 0;

  for (const fb of feedbackList) {
    ratingSum += fb.rating || 0;
    const sentiment = fb.aiAnalysis?.sentiment || 'Neutral';
    if (sentimentCounts[sentiment] !== undefined) sentimentCounts[sentiment]++;

    const cats = fb.aiAnalysis?.categories?.length ? fb.aiAnalysis.categories : ['Overall Experience'];
    for (const c of cats) {
      if (!categoryMap[c]) categoryMap[c] = { category: c, count: 0, totalRating: 0, negativeCount: 0 };
      categoryMap[c].count++;
      categoryMap[c].totalRating += fb.rating || 0;
      if (sentiment === 'Negative') categoryMap[c].negativeCount++;
    }

    if (fb.aiAnalysis?.complaints?.length) {
      for (const comp of fb.aiAnalysis.complaints) {
        allComplaints.push({ text: comp, category: fb.aiAnalysis.primaryCategory || 'General' });
      }
    }
  }

  const averageRating = Number((ratingSum / total).toFixed(2));
  const categoryStats = Object.values(categoryMap).map((c) => ({
    category: c.category,
    count: c.count,
    avgRating: c.count > 0 ? Number((c.totalRating / c.count).toFixed(1)) : 0,
    negativeCount: c.negativeCount,
  }));

  // Group recurring complaint themes
  const themeCounts = {};
  const themePatterns = [
    { label: 'Wait time & slow service during peak hours', regex: /(wait|slow|delay|late|queue)/i },
    { label: 'Food temperature or seasoning consistency', regex: /(cold|salty|bland|overcooked|stale)/i },
    { label: 'Pricing & perceived portion value', regex: /(expensive|overpriced|price|portion|small)/i },
    { label: 'Noise level or seating comfort', regex: /(noisy|loud|ambience|table|tight)/i },
  ];

  for (const comp of allComplaints) {
    let matched = false;
    for (const tp of themePatterns) {
      if (tp.regex.test(comp.text)) {
        themeCounts[tp.label] = (themeCounts[tp.label] || 0) + 1;
        matched = true;
      }
    }
    if (!matched) {
      themeCounts[comp.text] = (themeCounts[comp.text] || 0) + 1;
    }
  }

  const frequentComplaints = Object.entries(themeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([issue, mentions]) => ({ issue, mentions }));

  const posPct = Math.round((sentimentCounts.Positive / total) * 100);
  const topCat = [...categoryStats].sort((a, b) => b.count - a.count)[0];
  const weakestCat = [...categoryStats].filter((c) => c.count > 0).sort((a, b) => a.avgRating - b.avgRating)[0];

  let overallSummary = `${posPct}% of ${total} customer reviews are positive with an average rating of ${averageRating}/5. Most discussed area is ${topCat?.category || 'Food Quality'}${weakestCat && weakestCat.avgRating < 4 ? `, while ${weakestCat.category} (${weakestCat.avgRating}★) shows the biggest room for improvement` : ''}.`;

  const actionableSuggestions = [];
  if (frequentComplaints.some((c) => /wait|slow/i.test(c.issue))) {
    actionableSuggestions.push('Enable proactive "Almost Your Turn" alerts and pre-assign tables 10 minutes before peak slots.');
  }
  if (frequentComplaints.some((c) => /temperature|seasoning/i.test(c.issue))) {
    actionableSuggestions.push('Add a quick kitchen pass quality check before serving hot mains and tandoor platters.');
  }
  if (frequentComplaints.some((c) => /price|portion/i.test(c.issue))) {
    actionableSuggestions.push('Promote curated chef combos under ₹599 on the QR Smart Menu to improve perceived value.');
  }
  if (frequentComplaints.some((c) => /noise|ambience/i.test(c.issue))) {
    actionableSuggestions.push('Lower ambient music volume by 15% between 8:00 PM and 10:00 PM in the Indoor Lounge.');
  }
  if (actionableSuggestions.length === 0) {
    actionableSuggestions.push('Maintain culinary consistency and feature top-rated dishes in the AI Recommended showcase.');
  }

  let engine = 'rule-based';
  const aiSummary = await callGemini(
    `Summarize these restaurant feedback stats for the owner in 2 crisp sentences and 3 bullet suggestions:
Total=${total}, AvgRating=${averageRating}/5, Positive=${sentimentCounts.Positive}, Neutral=${sentimentCounts.Neutral}, Negative=${sentimentCounts.Negative}.
Complaints: ${frequentComplaints.map((c) => `${c.issue} (${c.mentions})`).join('; ') || 'None'}.
Return JSON: {"overallSummary": string, "actionableSuggestions": string[]}`,
    { jsonMode: true, temperature: 0.3 }
  );

  if (aiSummary) {
    try {
      const parsed = JSON.parse(aiSummary);
      if (parsed.overallSummary) overallSummary = parsed.overallSummary;
      if (Array.isArray(parsed.actionableSuggestions) && parsed.actionableSuggestions.length) {
        actionableSuggestions.splice(0, actionableSuggestions.length, ...parsed.actionableSuggestions.slice(0, 4));
      }
      engine = 'gemini';
    } catch {
      // Keep rule-based summary
    }
  }

  return {
    totalReviews: total,
    averageRating,
    sentimentCounts,
    categoryStats,
    frequentComplaints,
    overallSummary,
    actionableSuggestions,
    engine,
  };
}
