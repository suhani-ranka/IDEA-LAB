import { useEffect, useState } from 'react';
import { Star, Send, Sparkles, MessageSquareHeart } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function FeedbackPage() {
  const { customer, customerToken } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({
    customerName: customer?.name || '',
    rating: 5,
    visitType: 'Dine-In',
    comment: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedFeedback, setSubmittedFeedback] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (customer?.name) {
      setForm((f) => ({ ...f, customerName: f.customerName || customer.name }));
    }
  }, [customer]);

  const loadReviews = () => {
    apiRequest('/api/feedback?limit=12')
      .then((res) => setReviews(res.reviews || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/feedback', {
        method: 'POST',
        token: customerToken,
        body: form,
      });
      setSubmittedFeedback(res.feedback);
      setForm((f) => ({ ...f, comment: '' }));
      loadReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const sentimentColor = (s) => {
    if (s === 'Positive') return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
    if (s === 'Negative') return 'bg-rose-500/15 text-rose-600 dark:text-rose-300';
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in">
      <div className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
          Share Your Experience
        </p>
        <h1 className="font-serif-display text-3xl sm:text-5xl font-bold mt-1">
          Dining Feedback
        </h1>
        <p className="text-sm text-secondary-theme mt-2">
          Every review is analyzed by DINEZY AI to highlight what you loved and help our team improve.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Feedback Form */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleSubmit} className="theme-card rounded-3xl p-6 sm:p-8 space-y-4">
            <h2 className="font-serif-display text-2xl font-bold flex items-center gap-2">
              <MessageSquareHeart className="w-5 h-5 text-[#C56E52]" /> Rate Your Visit
            </h2>

            {error && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-500/12 text-rose-600 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs text-muted-theme block mb-1.5">Your Rating</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setForm({ ...form, rating: star })}
                    className="p-1 transition hover:scale-110"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= form.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-muted-theme opacity-40'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-sm font-semibold ml-2">{form.rating} / 5</span>
              </div>
            </div>

            <input
              type="text"
              required
              placeholder="Your Name"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="w-full px-4 py-3 rounded-xl theme-elevated text-sm"
            />

            <select
              value={form.visitType}
              onChange={(e) => setForm({ ...form, visitType: e.target.value })}
              className="w-full px-4 py-3 rounded-xl theme-elevated text-sm"
            >
              <option value="Dine-In">Dine-In</option>
              <option value="Reservation">Table Reservation</option>
              <option value="QR Menu">QR Smart Menu</option>
              <option value="Walk-In Queue">Walk-In Live Queue</option>
            </select>

            <textarea
              rows="4"
              required
              placeholder="Tell us about the food quality, service, pricing, or ambience..."
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
            />

            <button
              type="submit"
              disabled={submitting}
              className="btn-terracotta w-full py-3.5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" /> {submitting ? 'Analyzing & Saving...' : 'Submit Feedback'}
            </button>
          </form>

          {submittedFeedback && (
            <div className="theme-card rounded-3xl p-6 space-y-3 border border-[#C56E52]/30 animate-chat-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#C56E52] inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Instant AI Feedback Tagging
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${sentimentColor(
                    submittedFeedback.aiAnalysis?.sentiment
                  )}`}
                >
                  {submittedFeedback.aiAnalysis?.sentiment}
                </span>
              </div>
              <p className="text-xs text-secondary-theme">
                Detected Categories:{' '}
                <strong>
                  {(submittedFeedback.aiAnalysis?.categories || []).join(', ')}
                </strong>
              </p>
            </div>
          )}
        </div>

        {/* Recent Reviews List */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold">Recent Guest Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev._id} className="theme-card rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                      ))}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${sentimentColor(
                        rev.aiAnalysis?.sentiment
                      )}`}
                    >
                      {rev.aiAnalysis?.sentiment || 'Neutral'}
                    </span>
                  </div>
                  <p className="text-sm text-secondary-theme leading-relaxed">“{rev.comment}”</p>
                </div>
                <div className="mt-4 pt-3 border-t theme-border flex items-center justify-between text-xs">
                  <span className="font-semibold">{rev.customerName}</span>
                  <span className="text-muted-theme">{rev.visitType}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
