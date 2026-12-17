import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Sparkles, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function OwnerLoginPage() {
  const { loginOwner } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginOwner(email, password);
      navigate('/owner/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 animate-page-in">
      <div className="max-w-md w-full theme-card rounded-3xl p-8 space-y-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-theme hover:text-[#C56E52]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Customer Website
        </Link>

        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#382820] to-[#C56E52] text-white flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Restaurant Administration
          </p>
          <h1 className="font-serif-display text-3xl font-bold">Owner Portal Login</h1>
          <p className="text-xs text-secondary-theme">
            Manage reservations, floor tables, live queue, menu items, QR codes, and AI feedback insights.
          </p>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-muted-theme absolute left-3.5 top-3.5" />
            <input
              type="email"
              required
              placeholder="Owner Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
            />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-muted-theme absolute left-3.5 top-3.5" />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-terracotta w-full py-3.5 rounded-full font-semibold text-sm disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Enter Owner Dashboard'}
          </button>
        </form>

        <div className="pt-4 border-t theme-border text-center">
          <button
            type="button"
            onClick={() => {
              setEmail('owner@dinezy.in');
              setPassword('owner123');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C56E52] hover:underline"
          >
            <Sparkles className="w-3.5 h-3.5" /> Fill Demo Owner Credentials (owner@dinezy.in)
          </button>
        </div>
      </div>
    </div>
  );
}
