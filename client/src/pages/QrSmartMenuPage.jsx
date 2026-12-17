import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  QrCode,
  Sparkles,
  CalendarCheck,
  LogIn,
  Search,
  MapPin,
  Bot,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import DishCard from '../components/DishCard';

const CATEGORIES = ['All', 'Starters', 'Main Course', 'Desserts', 'Beverages'];

export default function QrSmartMenuPage() {
  const { tableNumber = '1' } = useParams();
  const navigate = useNavigate();
  const { customer, customerToken } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest(`/api/qr/resolve/${encodeURIComponent(tableNumber)}`, { token: customerToken })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [tableNumber, customerToken]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-14 space-y-6">
        <div className="h-36 rounded-3xl theme-card animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-2xl theme-card animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <QrCode className="w-12 h-12 text-[#C56E52] mx-auto" />
        <h1 className="font-serif-display text-3xl font-bold">Table QR Not Found</h1>
        <p className="text-sm text-secondary-theme">{error || 'Invalid table code.'}</p>
        <Link to="/menu" className="btn-terracotta px-6 py-3 rounded-full text-sm font-semibold inline-block">
          Browse Regular Menu
        </Link>
      </div>
    );
  }

  const { table, restaurant, menuItems, recommendations, liveWait } = data;

  const filteredMenu = (menuItems || []).filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (vegOnly && !item.isVeg) return false;
    if (
      search.trim() &&
      !`${item.name} ${item.description}`.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-page-in">
      {/* Identified Table Banner */}
      <div className="theme-card rounded-[2rem] p-6 sm:p-8 mb-8 bg-gradient-to-br from-[#C56E52]/12 via-[var(--bg-card)] to-[#89927A]/10 border border-[#C56E52]/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C56E52] text-white text-xs font-bold">
              <QrCode className="w-3.5 h-3.5" /> Table #{table.tableNumber} Detected Automatically
            </div>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold">
              Welcome to {restaurant?.name || 'DINEZY'}
            </h1>
            <p className="text-sm text-secondary-theme flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-[#C56E52]" /> {table.section} ({table.capacity} Seats)
              </span>
              <span>•</span>
              <span>No login required to browse</span>
              {liveWait && (
                <>
                  <span>•</span>
                  <span>Kitchen Wait: {liveWait.rangeText}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Quick Table Switcher for demo convenience */}
            <select
              value={table.tableNumber}
              onChange={(e) => navigate(`/qr-menu/${e.target.value}`)}
              aria-label="Preview another table QR"
              className="px-3.5 py-2.5 rounded-full theme-elevated text-xs font-semibold"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <option key={num} value={num}>
                  Switch Table #{num}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('dinezy:open-assistant'))}
              className="px-4 py-2.5 rounded-full theme-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:text-[#C56E52]"
            >
              <Bot className="w-4 h-4 text-[#C56E52]" /> Ask AI Waiter
            </button>

            <Link
              to="/book"
              className="btn-terracotta px-4 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <CalendarCheck className="w-4 h-4" /> Book Future Visit
            </Link>

            {!customer && (
              <Link
                to="/auth"
                className="px-4 py-2.5 rounded-full border theme-border text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#C56E52]"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Personalized Table Recommendations */}
      {recommendations?.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-5">
            <Sparkles className="w-5 h-5 text-[#C56E52]" />
            <h2 className="font-serif-display text-2xl font-bold">
              Recommended for Table #{table.tableNumber}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recommendations.map((dish) => (
              <DishCard key={dish._id} dish={dish} reason={dish.reason} matchScore={dish.matchScore} compact />
            ))}
          </div>
        </section>
      )}

      {/* Full Live QR Menu */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                  category === cat
                    ? 'bg-[#C56E52] text-white'
                    : 'theme-surface text-secondary-theme hover:text-[#C56E52]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                vegOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'theme-border text-secondary-theme'
              }`}
            >
              Veg Only
            </button>
            <div className="relative">
              <Search className="w-4 h-4 text-muted-theme absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search menu..."
                className="pl-9 pr-3 py-2 rounded-full theme-card text-xs sm:text-sm w-44 sm:w-56"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMenu.map((dish) => (
            <DishCard key={dish._id} dish={dish} />
          ))}
        </div>
      </section>
    </div>
  );
}
