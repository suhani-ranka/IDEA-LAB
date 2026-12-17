import { useEffect, useState } from 'react';
import {
  Users,
  Clock,
  Sparkles,
  BellRing,
  LogOut,
  Search,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function LiveQueuePage() {
  const { customer, customerToken } = useAuth();
  const { socket } = useSocket();

  const [queue, setQueue] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);

  const [myTicketCode, setMyTicketCode] = useState(() => localStorage.getItem('dinezy_queue_ticket') || '');
  const [trackInput, setTrackInput] = useState('');
  const [trackedEntry, setTrackedEntry] = useState(null);
  const [trackError, setTrackError] = useState('');

  const [form, setForm] = useState({
    customerName: customer?.name || '',
    customerPhone: customer?.phone || '',
    partySize: 2,
    notes: '',
  });
  const [joining, setJoining] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (customer) {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || customer.name || '',
        customerPhone: f.customerPhone || customer.phone || '',
      }));
    }
  }, [customer]);

  const loadLiveQueue = async (partySizeParam = form.partySize) => {
    try {
      const res = await apiRequest(`/api/queue/live?partySize=${partySizeParam}`);
      setQueue(res.queue || []);
      setPrediction(res.prediction || null);

      if (myTicketCode) {
        const match = (res.queue || []).find((q) => q.queueNumber === myTicketCode);
        if (match) {
          setTrackedEntry(match);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLiveQueue();
  }, [myTicketCode]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadLiveQueue();
    socket.on('queue:updated', refresh);
    socket.on('table:updated', refresh);
    socket.on('waittime:updated', refresh);
    return () => {
      socket.off('queue:updated', refresh);
      socket.off('table:updated', refresh);
      socket.off('waittime:updated', refresh);
    };
  }, [socket, myTicketCode, form.partySize]);

  const handleJoinQueue = async (e) => {
    e.preventDefault();
    setJoining(true);
    setFormError('');
    try {
      const res = await apiRequest('/api/queue/join', {
        method: 'POST',
        token: customerToken,
        body: form,
      });
      localStorage.setItem('dinezy_queue_ticket', res.entry.queueNumber);
      setMyTicketCode(res.entry.queueNumber);
      setTrackedEntry(res.entry);
      await loadLiveQueue();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setJoining(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    setTrackError('');
    try {
      const res = await apiRequest(`/api/queue/track/${encodeURIComponent(trackInput.trim())}`);
      setTrackedEntry(res.entry);
      setMyTicketCode(res.entry.queueNumber);
      localStorage.setItem('dinezy_queue_ticket', res.entry.queueNumber);
    } catch (err) {
      setTrackError(err.message);
    }
  };

  const handleLeaveQueue = async (entryId) => {
    try {
      await apiRequest(`/api/queue/${entryId}/leave`, { method: 'POST' });
      localStorage.removeItem('dinezy_queue_ticket');
      setMyTicketCode('');
      setTrackedEntry(null);
      await loadLiveQueue();
    } catch {
      // ignore
    }
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'Your Turn':
        return 'bg-emerald-500 text-white animate-pulse';
      case 'Almost Your Turn':
        return 'bg-[#C56E52] text-white';
      default:
        return 'theme-surface text-secondary-theme';
    }
  };

  const activeTicket = queue.find((q) => q.queueNumber === myTicketCode) || trackedEntry;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Real-Time Telemetry
          </p>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold mt-1">
            Live Queue & AI Wait Prediction
          </h1>
          <p className="text-sm text-secondary-theme mt-2">
            Join the digital queue, monitor your position dynamically, and receive instant turn alerts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadLiveQueue()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full theme-surface text-xs font-semibold hover:text-[#C56E52] self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Sync Live Status
        </button>
      </div>

      {/* AI Wait-Time Telemetry Banner */}
      {prediction && (
        <div className="theme-card rounded-3xl p-6 sm:p-8 mb-8 bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-surface)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C56E52]">
                <Sparkles className="w-4 h-4" /> AI Waiting-Time Prediction
              </div>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold">
                {prediction.rangeText}
              </h2>
              <p className="text-sm text-secondary-theme leading-relaxed">{prediction.insight}</p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="theme-elevated rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold text-[#C56E52]">{prediction.breakdown.queueLength}</p>
                <p className="text-xs text-muted-theme mt-1">Parties Waiting</p>
              </div>
              <div className="theme-elevated rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold text-[#89927A]">
                  {prediction.breakdown.availableTables}
                </p>
                <p className="text-xs text-muted-theme mt-1">Tables Open</p>
              </div>
              <div className="theme-elevated rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold">{prediction.breakdown.occupiedTables}</p>
                <p className="text-xs text-muted-theme mt-1">Occupied Now</p>
              </div>
              <div className="theme-elevated rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold">
                  {prediction.breakdown.upcomingBookingsNextHour}
                </p>
                <p className="text-xs text-muted-theme mt-1">Upcoming Slots</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Highlighted Personal Ticket */}
      {activeTicket && ['Waiting', 'Almost Your Turn', 'Your Turn'].includes(activeTicket.status) && (
        <div className="mb-8 rounded-3xl p-6 sm:p-8 border-2 border-[#C56E52] bg-[#C56E52]/8 space-y-4 animate-chat-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#C56E52] text-white flex flex-col items-center justify-center font-bold">
                <span className="text-[10px] uppercase opacity-80">Ticket</span>
                <span className="text-sm">{activeTicket.queueNumber}</span>
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-serif-display text-2xl font-bold">
                    {activeTicket.customerName} (Party of {activeTicket.partySize})
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusBadge(activeTicket.status)}`}>
                    {activeTicket.status}
                  </span>
                </div>
                <p className="text-sm text-secondary-theme mt-1">
                  Current Position: <strong>#{activeTicket.position || 1}</strong> • Estimated Wait:{' '}
                  <strong>
                    {activeTicket.status === 'Your Turn'
                      ? 'Ready Now!'
                      : `~${activeTicket.estimatedWaitMinutes} mins`}
                  </strong>
                  {activeTicket.assignedTableNumber
                    ? ` • Assigned Table #${activeTicket.assignedTableNumber}`
                    : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleLeaveQueue(activeTicket._id)}
              className="px-4 py-2 rounded-full border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-500/10 inline-flex items-center gap-1.5 self-start sm:self-center"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Queue
            </button>
          </div>

          {activeTicket.status === 'Almost Your Turn' && (
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#A6533C] dark:text-[#E8B49B]">
              <BellRing className="w-4 h-4 animate-bounce" />
              Your turn is approaching! Please stay near the DINEZY host lounge.
            </div>
          )}

          {activeTicket.status === 'Your Turn' && (
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5" />
              Your table is ready! Please check in with our host right now.
            </div>
          )}

          {/* Animated Progress Indicator */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-semibold text-muted-theme">
              <span>Joined Queue</span>
              <span>Almost Your Turn</span>
              <span>Your Turn</span>
            </div>
            <div className="h-2.5 rounded-full theme-surface overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C56E52] to-[#89927A] transition-all duration-700"
                style={{
                  width:
                    activeTicket.status === 'Your Turn'
                      ? '100%'
                      : activeTicket.status === 'Almost Your Turn'
                        ? '72%'
                        : `${Math.max(22, 65 - (activeTicket.position || 1) * 12)}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Join Queue Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="theme-card rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="font-serif-display text-2xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-[#C56E52]" /> Join the Digital Queue
            </h2>
            <p className="text-xs text-secondary-theme">
              Skip standing at the entrance. Receive a live ticket number and dynamic wait updates.
            </p>

            {formError && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-500/12 text-rose-600 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleJoinQueue} className="space-y-3.5">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
              />
              <input
                type="tel"
                placeholder="Mobile Number (for turn alerts)"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
              />
              <div>
                <label className="text-xs text-muted-theme block mb-1">Party Size</label>
                <select
                  value={form.partySize}
                  onChange={(e) => {
                    const size = Number(e.target.value);
                    setForm({ ...form, partySize: size });
                    loadLiveQueue(size);
                  }}
                  className="w-full px-4 py-3 rounded-xl theme-elevated text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Seating preference (e.g., Patio, High Chair)"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
              />
              <button
                type="submit"
                disabled={joining}
                className="btn-terracotta w-full py-3.5 rounded-full font-semibold text-sm disabled:opacity-60"
              >
                {joining ? 'Assigning Queue Number...' : 'Get Queue Number'}
              </button>
            </form>
          </div>

          {/* Lookup existing ticket */}
          <form onSubmit={handleTrack} className="theme-card rounded-3xl p-6 space-y-3">
            <h3 className="font-serif-display font-bold text-lg">Track Existing Ticket</h3>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted-theme absolute left-3 top-3" />
                <input
                  type="text"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder="Enter Queue # (e.g. Q-001)"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl theme-elevated text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#C56E52] text-white text-sm font-semibold"
              >
                Track
              </button>
            </div>
            {trackError && <p className="text-xs text-rose-500">{trackError}</p>}
          </form>
        </div>

        {/* Live Queue Board */}
        <div className="lg:col-span-7">
          <div className="theme-card rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl font-bold">Live Queue Board</h2>
              <span className="text-xs font-semibold px-3 py-1 rounded-full theme-surface">
                {queue.length} Active {queue.length === 1 ? 'Party' : 'Parties'}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-20 rounded-2xl theme-surface animate-pulse" />
                ))}
              </div>
            ) : queue.length === 0 ? (
              <div className="theme-surface rounded-2xl p-10 text-center space-y-2">
                <p className="font-serif-display text-xl font-bold">No Wait Right Now!</p>
                <p className="text-sm text-secondary-theme">
                  Tables are open for immediate seating.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {queue.map((entry) => {
                  const isMine = entry.queueNumber === myTicketCode;
                  return (
                    <div
                      key={entry._id}
                      className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isMine
                          ? 'border-[#C56E52] bg-[#C56E52]/8'
                          : 'theme-elevated theme-border'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl theme-surface flex flex-col items-center justify-center font-bold shrink-0">
                          <span className="text-[10px] text-muted-theme">POS</span>
                          <span className="text-base text-[#C56E52]">#{entry.position}</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">{entry.queueNumber}</span>
                            <span className="font-semibold text-sm">• {entry.customerName}</span>
                            {isMine && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#C56E52] text-white font-bold">
                                YOU
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-theme mt-0.5">
                            Party of {entry.partySize}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <div className="text-right">
                          <p className="text-xs font-bold flex items-center gap-1 justify-end">
                            <Clock className="w-3.5 h-3.5 text-[#C56E52]" />
                            {entry.status === 'Your Turn'
                              ? 'Now'
                              : `~${entry.estimatedWaitMinutes} mins`}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(entry.status)}`}
                        >
                          {entry.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
