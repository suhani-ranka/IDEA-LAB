import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Heart, Save, CheckCircle2, CalendarCheck } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import DishCard from '../components/DishCard';

export default function ProfilePage() {
  const { customer, customerToken, setCustomer, loadingAuth } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    dietaryPreference: 'Any',
    spicePreference: 'Medium',
    budgetMax: 600,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loadingAuth && !customer) {
      navigate('/auth', { state: { from: '/profile' } });
    }
    if (customer) {
      setForm({
        name: customer.name || '',
        phone: customer.phone || '',
        dietaryPreference: customer.dietaryPreference || 'Any',
        spicePreference: customer.spicePreference || 'Medium',
        budgetMax: customer.budgetMax || 600,
      });
    }
  }, [customer, loadingAuth, navigate]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      const res = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        token: customerToken,
        body: form,
      });
      setCustomer(res.user);
      setSavedMsg('Profile & taste preferences saved!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!customer) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C56E52] to-[#A6533C] text-white flex items-center justify-center text-2xl font-serif-display font-bold shadow-md">
            {customer.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <h1 className="font-serif-display text-3xl font-bold">{customer.name}</h1>
            <p className="text-sm text-muted-theme">{customer.email}</p>
          </div>
        </div>
        <Link
          to="/my-bookings"
          className="btn-terracotta px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 self-start"
        >
          <CalendarCheck className="w-4 h-4" /> View My Bookings
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSave} className="lg:col-span-5 theme-card rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold flex items-center gap-2">
            <User className="w-5 h-5 text-[#C56E52]" /> Profile & Dining Preferences
          </h2>

          {savedMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-[#89927A]/15 text-[#89927A] text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {savedMsg}
            </div>
          )}
          {error && <div className="text-xs text-rose-500">{error}</div>}

          <div>
            <label className="text-xs text-muted-theme block mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-muted-theme block mb-1">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-theme block mb-1">Dietary Preference</label>
              <select
                value={form.dietaryPreference}
                onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl theme-elevated text-sm"
              >
                <option value="Any">Any</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Vegan">Vegan</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-theme block mb-1">Spice Level</label>
              <select
                value={form.spicePreference}
                onChange={(e) => setForm({ ...form, spicePreference: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl theme-elevated text-sm"
              >
                <option value="Mild">Mild</option>
                <option value="Medium">Medium</option>
                <option value="Spicy">Spicy</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-theme block mb-1">
              Preferred Dish Budget: <strong>₹{form.budgetMax}</strong>
            </label>
            <input
              type="range"
              min="200"
              max="1000"
              step="50"
              value={form.budgetMax}
              onChange={(e) => setForm({ ...form, budgetMax: Number(e.target.value) })}
              className="w-full accent-[#C56E52]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-terracotta w-full py-3 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        {/* Favorite Dishes */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#C56E52] fill-[#C56E52]" /> Saved Favorite Dishes (
            {customer.favoriteDishes?.length || 0})
          </h2>

          {!customer.favoriteDishes?.length ? (
            <div className="theme-card rounded-3xl p-10 text-center space-y-3">
              <p className="text-secondary-theme text-sm">
                You haven’t saved any favorite dishes yet. Tap the heart icon on any dish in our menu!
              </p>
              <Link to="/menu" className="btn-terracotta px-5 py-2.5 rounded-full text-xs font-semibold inline-block">
                Explore Menu
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {customer.favoriteDishes.map((dish) => (
                <DishCard key={dish._id} dish={dish} compact />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
