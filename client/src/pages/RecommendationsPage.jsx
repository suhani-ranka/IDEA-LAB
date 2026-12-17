import { useEffect, useState } from 'react';
import { Sparkles, Sliders, Bot } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import DishCard from '../components/DishCard';

export default function RecommendationsPage() {
  const { customer, customerToken } = useAuth();
  const [dietary, setDietary] = useState(customer?.dietaryPreference || 'Any');
  const [maxPrice, setMaxPrice] = useState(customer?.budgetMax || 600);
  const [spiceLevel, setSpiceLevel] = useState(customer?.spicePreference || '');
  const [category, setCategory] = useState('All');
  const [mood, setMood] = useState('');

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState('');
  const [engine, setEngine] = useState('rule-based');
  const [loading, setLoading] = useState(true);

  const fetchRecs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        dietary,
        maxPrice: String(maxPrice),
        category,
        limit: '8',
        useAi: 'true',
      });
      if (spiceLevel) params.set('spiceLevel', spiceLevel);
      if (mood.trim()) params.set('mood', mood.trim());

      const res = await apiRequest(`/api/ai/recommendations?${params.toString()}`, {
        token: customerToken,
      });
      setItems(res.items || []);
      setSummary(res.summary || '');
      setEngine(res.engine || 'rule-based');
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecs();
  }, [dietary, maxPrice, spiceLevel, category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            AI Culinary Concierge
          </p>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold mt-1">
            Recommended For You
          </h1>
          <p className="text-sm text-secondary-theme mt-2">
            Tell DINEZY what you’re craving, your dietary preference, and budget — we’ll match the best dishes from today’s live kitchen menu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('dinezy:open-assistant'))}
          className="px-5 py-2.5 rounded-full theme-surface text-xs font-semibold inline-flex items-center gap-2 hover:text-[#C56E52] self-start"
        >
          <Bot className="w-4 h-4 text-[#C56E52]" /> Chat with AI Assistant
        </button>
      </div>

      {/* Preference Controls */}
      <div className="theme-card rounded-3xl p-6 mb-8 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Sliders className="w-4 h-4 text-[#C56E52]" /> Your Taste & Budget Preferences
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs text-muted-theme block mb-1.5">Dietary Filter</label>
            <select
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl theme-elevated text-sm"
            >
              <option value="Any">All (Veg & Non-Veg)</option>
              <option value="Vegetarian">Vegetarian Only</option>
              <option value="Non-Vegetarian">Non-Vegetarian Only</option>
              <option value="Vegan">Vegan Friendly</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-muted-theme block mb-1.5">
              Max Price: <strong className="text-[#C56E52]">₹{maxPrice}</strong>
            </label>
            <input
              type="range"
              min="200"
              max="700"
              step="25"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#C56E52] mt-2"
            />
          </div>

          <div>
            <label className="text-xs text-muted-theme block mb-1.5">Spice Preference</label>
            <select
              value={spiceLevel}
              onChange={(e) => setSpiceLevel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl theme-elevated text-sm"
            >
              <option value="">Any Spice</option>
              <option value="Mild">Mild</option>
              <option value="Medium">Medium</option>
              <option value="Spicy">Spicy</option>
              <option value="None">Sweet / No Spice</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-muted-theme block mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl theme-elevated text-sm"
            >
              <option value="All">All Categories</option>
              <option value="Starters">Starters</option>
              <option value="Main Course">Main Course</option>
              <option value="Desserts">Desserts</option>
              <option value="Beverages">Beverages</option>
            </select>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchRecs();
          }}
          className="flex flex-col sm:flex-row gap-3 pt-2"
        >
          <input
            type="text"
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            placeholder="Describe a craving (e.g., smoky, creamy, refreshing, chocolate, truffle)..."
            className="flex-1 px-4 py-2.5 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
          />
          <button
            type="submit"
            className="btn-terracotta px-6 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> Refresh AI Picks
          </button>
        </form>
      </div>

      {/* AI Summary */}
      {summary && (
        <div className="mb-6 px-5 py-3.5 rounded-2xl theme-surface border theme-border flex items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#C56E52] shrink-0" />
            <span>{summary}</span>
          </div>
          <span className="text-[11px] uppercase tracking-wider text-muted-theme shrink-0">
            {engine === 'gemini' ? 'Gemini AI' : 'Smart Taste Engine'}
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-2xl theme-card animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((dish) => (
            <DishCard key={dish._id} dish={dish} reason={dish.reason} matchScore={dish.matchScore} />
          ))}
        </div>
      )}
    </div>
  );
}
