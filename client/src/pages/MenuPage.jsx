import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import DishCard from '../components/DishCard';

const CATEGORIES = ['All', 'Starters', 'Main Course', 'Desserts', 'Beverages'];

export default function MenuPage() {
  const { socket } = useSocket();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [dietFilter, setDietFilter] = useState('all'); // all | veg | nonveg
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('popular');

  const fetchMenu = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('search', search.trim());
      if (dietFilter === 'veg') params.set('isVeg', 'true');
      if (dietFilter === 'nonveg') params.set('isVeg', 'false');
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (sort !== 'popular') params.set('sort', sort);

      const res = await apiRequest(`/api/menu?${params.toString()}`);
      setItems(res.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchMenu, 180);
    return () => clearTimeout(timer);
  }, [category, search, dietFilter, maxPrice, sort]);

  useEffect(() => {
    if (!socket) return;
    socket.on('menu:updated', fetchMenu);
    return () => socket.off('menu:updated', fetchMenu);
  }, [socket, category, search, dietFilter, maxPrice, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Live Kitchen Menu
          </p>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold mt-1">
            Digital Restaurant Menu
          </h1>
          <p className="text-sm text-secondary-theme mt-2">
            Real-time dish availability, pricing, and chef highlights directly from our kitchen.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full theme-surface text-xs font-semibold text-[#89927A]">
          <Sparkles className="w-4 h-4 text-[#C56E52]" />
          {items.length} Dishes Shown
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition ${
              category === cat
                ? 'bg-[#C56E52] text-white shadow-sm'
                : 'theme-surface text-secondary-theme hover:text-[#C56E52]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search & Filters Bar */}
      <div className="theme-card rounded-2xl p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 text-muted-theme absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes, ingredients, tags..."
            className="w-full pl-10 pr-4 py-2 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
          />
        </div>

        <div className="flex items-center gap-1.5 theme-surface p-1 rounded-xl">
          {[
            { id: 'all', label: 'All' },
            { id: 'veg', label: 'Veg Only' },
            { id: 'nonveg', label: 'Non-Veg' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDietFilter(opt.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                dietFilter === opt.id ? 'bg-[#C56E52] text-white' : 'text-secondary-theme'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-muted-theme shrink-0" />
          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full px-3 py-2 rounded-xl theme-elevated text-sm"
          >
            <option value="">Any Price</option>
            <option value="250">Under ₹250</option>
            <option value="300">Under ₹300</option>
            <option value="450">Under ₹450</option>
            <option value="600">Under ₹600</option>
          </select>
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="w-full px-3 py-2 rounded-xl theme-elevated text-sm"
        >
          <option value="popular">Sort: Most Popular</option>
          <option value="rating">Sort: Highest Rated</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="theme-card rounded-2xl h-80 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="theme-card rounded-3xl p-12 text-center space-y-3">
          <p className="font-serif-display text-2xl font-bold">No matching dishes found</p>
          <p className="text-sm text-secondary-theme">
            Try clearing a price filter or switching categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setSearch('');
              setDietFilter('all');
              setMaxPrice('');
            }}
            className="btn-terracotta px-5 py-2 rounded-full text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((dish) => (
            <DishCard key={dish._id} dish={dish} />
          ))}
        </div>
      )}
    </div>
  );
}
