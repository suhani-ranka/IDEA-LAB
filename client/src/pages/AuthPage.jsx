import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Mail, Lock, User, Phone, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { loginCustomer, signupCustomer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';
  const infoMessage = location.state?.message || '';

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dietaryPreference: 'Any',
    spicePreference: 'Medium',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginCustomer(form.email, form.password);
      } else {
        await signupCustomer(form);
      }
      navigate(redirectTo);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCustomer = () => {
    setMode('login');
    setForm((f) => ({ ...f, email: 'aarav@dinezy.in', password: 'customer123' }));
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 animate-page-in">
      <div className="theme-card rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#C56E52] to-[#A6533C] text-white flex items-center justify-center mx-auto shadow-md">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h1 className="font-serif-display text-3xl font-bold">
            {mode === 'login' ? 'Welcome Back' : 'Join DINEZY'}
          </h1>
          <p className="text-sm text-secondary-theme">
            {mode === 'login'
              ? 'Sign in to manage bookings, favorites, and personalized AI taste picks.'
              : 'Create your guest profile for instant table reservations and smart picks.'}
          </p>
        </div>

        {infoMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-[#C56E52]/12 text-[#A6533C] dark:text-[#E8B49B] text-xs font-medium text-center">
            {infoMessage}
          </div>
        )}

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-2xl theme-surface">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-xl text-sm font-semibold transition ${
              mode === 'login' ? 'bg-[#C56E52] text-white shadow-sm' : 'text-secondary-theme'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 rounded-xl text-sm font-semibold transition ${
              mode === 'signup' ? 'bg-[#C56E52] text-white shadow-sm' : 'text-secondary-theme'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div className="relative">
                <User className="w-4 h-4 text-muted-theme absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                />
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-muted-theme absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  placeholder="Phone Number (optional)"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-muted-theme absolute left-3.5 top-3.5" />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-muted-theme absolute left-3.5 top-3.5" />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
            />
          </div>

          {mode === 'signup' && (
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
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-terracotta w-full py-3.5 rounded-xl font-semibold text-sm disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t theme-border text-center">
          <button
            type="button"
            onClick={fillDemoCustomer}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C56E52] hover:underline"
          >
            <Sparkles className="w-3.5 h-3.5" /> Fill Demo Guest Account (aarav@dinezy.in)
          </button>
        </div>
      </div>
    </div>
  );
}
