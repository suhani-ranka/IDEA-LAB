import { MenuItem } from '../models/MenuItem.js';
import { callGemini } from './geminiClient.js';

/**
 * Scores and ranks available dishes using customer preferences, budget, popularity,
 * and optional seed dish similarity.
 */
export async function getRecommendations({
  user = null,
  dietary = 'Any',
  maxPrice = null,
  spiceLevel = null,
  category = 'All',
  seedDishId = null,
  mood = '',
  limit = 6,
  useAi = false,
} = {}) {
  const items = await MenuItem.find({ isAvailable: true }).lean();
  if (!items.length) return { items: [], engine: 'rule-based', summary: '' };

  let seedDish = null;
  if (seedDishId) {
    seedDish = items.find((i) => String(i._id) === String(seedDishId)) || null;
  }

  const effectiveDietary =
    dietary && dietary !== 'Any'
      ? dietary
      : user?.dietaryPreference && user.dietaryPreference !== 'Any'
        ? user.dietaryPreference
        : 'Any';

  const effectiveSpice = spiceLevel || user?.spicePreference || null;
  const effectiveBudget = maxPrice ? Number(maxPrice) : null;
  const favoriteSet = new Set((user?.favoriteDishes || []).map((id) => String(id)));

  // Hard filter by dietary, category, and maxPrice if specified
  let candidates = items.filter((item) => {
    if (seedDish && String(item._id) === String(seedDish._id)) return false;
    if (effectiveDietary === 'Vegetarian' || effectiveDietary === 'Vegan') {
      if (!item.isVeg) return false;
      if (effectiveDietary === 'Vegan' && !item.tags?.includes('vegan')) {
        // Soften if few vegan tags: keep veg items without dairy keywords
        const lower = `${item.name} ${item.description}`.toLowerCase();
        if (lower.includes('paneer') || lower.includes('cream') || lower.includes('butter') || lower.includes('cheese')) {
          return false;
        }
      }
    } else if (effectiveDietary === 'Non-Vegetarian') {
      if (item.isVeg) return false;
    }
    if (category && category !== 'All' && item.category !== category) return false;
    if (effectiveBudget && item.price > effectiveBudget) return false;
    return true;
  });

  // If strict filter yielded nothing, relax budget/dietary minimally
  if (candidates.length === 0) {
    candidates = items.filter((item) => {
      if (seedDish && String(item._id) === String(seedDish._id)) return false;
      if (effectiveDietary === 'Vegetarian' && !item.isVeg) return false;
      if (effectiveDietary === 'Non-Vegetarian' && item.isVeg) return false;
      return true;
    });
  }

  const maxOrders = Math.max(...items.map((i) => i.orderCount || 0), 1);

  const scored = candidates.map((item) => {
    let score = 45;
    const reasons = [];

    // Popularity & chef signal
    const popRatio = (item.orderCount || 0) / maxOrders;
    score += popRatio * 20;
    if (item.isPopular) {
      score += 8;
      reasons.push('Guest favorite');
    }
    if (item.isChefSpecial) {
      score += 7;
      reasons.push("Chef's signature");
    }

    // Dietary / budget / spice alignment
    if (effectiveBudget && item.price <= effectiveBudget) {
      score += 8;
      reasons.push(`Under ₹${effectiveBudget}`);
    }
    if (effectiveSpice && item.spiceLevel === effectiveSpice) {
      score += 9;
      reasons.push(`${effectiveSpice} spice match`);
    }
    if (user?.preferredCategories?.includes(item.category)) {
      score += 6;
    }
    if (favoriteSet.has(String(item._id))) {
      score += 5;
      reasons.push('In your favorites');
    }

    // Mood keyword matching
    if (mood) {
      const m = mood.toLowerCase();
      const text = `${item.name} ${item.description} ${(item.tags || []).join(' ')} ${item.category}`.toLowerCase();
      const words = m.split(/\s+/).filter((w) => w.length > 2);
      const matched = words.filter((w) => text.includes(w));
      if (matched.length > 0) {
        score += matched.length * 10;
        reasons.push(`Matches "${matched[0]}"`);
      }
    }

    // Similarity to seedDish
    if (seedDish) {
      if (item.category === seedDish.category) {
        score += 12;
        reasons.push(`Pairs in ${seedDish.category}`);
      } else {
        // Complementary pairing bonus (e.g. Starter -> Main, Main -> Dessert/Beverage)
        score += 6;
        reasons.push(`Complements ${seedDish.name}`);
      }
      const seedTags = new Set(seedDish.tags || []);
      const overlap = (item.tags || []).filter((t) => seedTags.has(t));
      if (overlap.length > 0) {
        score += overlap.length * 8;
        reasons.push(`Shared flavor: ${overlap[0]}`);
      }
      if (item.isVeg === seedDish.isVeg) score += 5;
    }

    const matchScore = Math.min(99, Math.max(60, Math.round(score)));
    const reason =
      reasons.length > 0
        ? reasons.slice(0, 2).join(' • ')
        : `Highly rated (${item.rating.toFixed(1)}★) ${item.category}`;

    return {
      ...item,
      matchScore,
      reason,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore || b.orderCount - a.orderCount);
  const topItems = scored.slice(0, limit);

  let engine = 'rule-based';
  let summary = seedDish
    ? `Curated pairings & similar flavors inspired by ${seedDish.name}.`
    : `Personalized picks tailored for ${effectiveDietary === 'Any' ? 'all palates' : effectiveDietary} preferences${effectiveBudget ? ` under ₹${effectiveBudget}` : ''}.`;

  if (useAi && topItems.length > 0) {
    const compact = topItems.map((d) => `${d.name} (₹${d.price}, ${d.category})`).join(', ');
    const aiSummary = await callGemini(
      `Write 1 appetizing sentence explaining why these dishes fit the diner's preferences (dietary=${effectiveDietary}, budget=${effectiveBudget || 'any'}, mood=${mood || 'dining out'}): ${compact}`,
      { temperature: 0.5 }
    );
    if (aiSummary) {
      summary = aiSummary.trim();
      engine = 'gemini';
    }
  }

  return {
    items: topItems,
    engine,
    summary,
  };
}
