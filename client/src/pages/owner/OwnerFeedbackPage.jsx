import { useEffect, useState } from 'react';
import { Sparkles, AlertTriangle, Lightbulb, Star, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const SENTIMENT_COLORS = {
  Positive: '#89927A',
  Neutral: '#E8B49B',
  Negative: '#C56E52',
};

export default function OwnerFeedbackPage() {
  const { ownerToken } = useAuth();
  const [feedback, setFeedback] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reanalyzing, setReanalyzing] = useState(false);

  const loadAnalysis = () => {
    if (!ownerToken) return;
    apiRequest('/api/feedback/admin/analysis', { token: ownerToken })
      .then((res) => {
        setFeedback(res.feedback || []);
        setInsights(res.insights || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAnalysis();
  }, [ownerToken]);

  const handleReanalyze = async () => {
    setReanalyzing(true);
    try {
      const res = await apiRequest('/api/feedback/admin/reanalyze', {
        method: 'POST',
        token: ownerToken,
      });
      setFeedback(res.feedback || []);
      setInsights(res.insights || null);
    } finally {
      setReanalyzing(false);
    }
  };

  if (loading || !insights) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-3xl theme-card animate-pulse" />
        <div className="h-72 rounded-3xl theme-card animate-pulse" />
      </div>
    );
  }

  const sentimentChartData = [
    { name: 'Positive', value: insights.sentimentCounts.Positive },
    { name: 'Neutral', value: insights.sentimentCounts.Neutral },
    { name: 'Negative', value: insights.sentimentCounts.Negative },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-8 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            AI Intelligence
          </p>
          <h1 className="font-serif-display text-3xl font-bold mt-1">AI Feedback Analyser</h1>
        </div>

        <button
          type="button"
          onClick={handleReanalyze}
          disabled={reanalyzing}
          className="px-4 py-2 rounded-full theme-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:text-[#C56E52] self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} />
          {reanalyzing ? 'Analyzing...' : 'Re-run AI Analysis'}
        </button>
      </div>

      {/* Overall AI Sentiment Summary */}
      <div className="theme-card rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-surface)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C56E52]">
            <Sparkles className="w-4 h-4" /> Executive Sentiment Summary
          </span>
          <span className="text-xs font-semibold px-3 py-1 rounded-full theme-elevated">
            {insights.totalReviews} Reviews • Avg {insights.averageRating} ★
          </span>
        </div>
        <p className="text-base sm:text-lg font-medium leading-relaxed">{insights.overallSummary}</p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 theme-card rounded-3xl p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-bold">Sentiment Distribution</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {sentimentChartData.map((entry) => (
                    <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs font-semibold">
            {Object.entries(insights.sentimentCounts).map(([label, count]) => (
              <span key={label} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: SENTIMENT_COLORS[label] }}
                />
                {label}: {count}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 theme-card rounded-3xl p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-bold">Feedback Mentions by Category</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.categoryStats}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="category" fontSize={11} />
                <YAxis allowDecimals={false} fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" name="Mentions" fill="#C56E52" radius={[8, 8, 0, 0]} />
                <Bar dataKey="negativeCount" name="Negative Mentions" fill="#A6533C" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Complaints & Actionable Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="theme-card rounded-3xl p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-bold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#C56E52]" /> Frequently Mentioned Complaints
          </h2>
          {insights.frequentComplaints.length === 0 ? (
            <p className="text-sm text-muted-theme">No recurring complaints detected.</p>
          ) : (
            <div className="space-y-2.5">
              {insights.frequentComplaints.map((c) => (
                <div
                  key={c.issue}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl theme-surface text-sm"
                >
                  <span>{c.issue}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold shrink-0">
                    {c.mentions}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="theme-card rounded-3xl p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-bold flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-[#89927A]" /> Actionable Suggestions
          </h2>
          <div className="space-y-2.5">
            {insights.actionableSuggestions.map((sug, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl theme-surface text-sm leading-relaxed">
                {sug}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Categorized Reviews */}
      <div className="theme-card rounded-3xl p-6 space-y-4">
        <h2 className="font-serif-display text-xl font-bold">Analyzed Customer Reviews</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feedback.map((fb) => (
            <div key={fb._id} className="p-4 rounded-2xl theme-elevated border theme-border space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{fb.customerName}</span>
                  <span className="text-xs flex items-center gap-0.5 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-500" /> {fb.rating}
                  </span>
                </div>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: SENTIMENT_COLORS[fb.aiAnalysis?.sentiment || 'Neutral'] }}
                >
                  {fb.aiAnalysis?.sentiment || 'Neutral'}
                </span>
              </div>
              <p className="text-xs text-secondary-theme leading-relaxed">“{fb.comment}”</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(fb.aiAnalysis?.categories || []).map((cat) => (
                  <span key={cat} className="px-2 py-0.5 rounded-full theme-surface text-[10px] font-semibold">
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
