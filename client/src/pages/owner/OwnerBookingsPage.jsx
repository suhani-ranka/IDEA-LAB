import { useEffect, useState } from 'react';
import { Search, Check, X, Armchair, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function OwnerBookingsPage() {
  const { ownerToken } = useAuth();
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadBookings = async () => {
    if (!ownerToken) return;
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (dateFilter) params.set('date', dateFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/api/bookings?${params.toString()}`, { token: ownerToken });
      setBookings(res.bookings || []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [ownerToken, statusFilter, dateFilter, search]);

  useEffect(() => {
    if (!socket) return;
    socket.on('booking:updated', loadBookings);
    return () => socket.off('booking:updated', loadBookings);
  }, [socket, ownerToken, statusFilter, dateFilter, search]);

  const updateStatus = async (id, status) => {
    try {
      const res = await apiRequest(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        token: ownerToken,
        body: { status },
      });
      setFeedbackMsg(res.message);
      loadBookings();
    } catch (err) {
      setFeedbackMsg(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Reservations
          </p>
          <h1 className="font-serif-display text-3xl font-bold mt-1">Booking Management</h1>
        </div>
        {feedbackMsg && (
          <div className="px-4 py-2 rounded-full bg-[#89927A]/15 text-[#89927A] text-xs font-semibold">
            {feedbackMsg}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="theme-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-muted-theme absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking ID, name, email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl theme-elevated text-sm"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded-xl theme-elevated text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl theme-elevated text-sm"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Seated">Seated</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Bookings List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 rounded-2xl theme-card animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="theme-card rounded-3xl p-10 text-center text-sm text-muted-theme">
          No bookings match these filters.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="theme-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#C56E52]">{b.bookingCode}</span>
                  <span className="font-semibold">{b.customerName}</span>
                  <span className="px-2.5 py-0.5 rounded-full theme-surface text-xs font-semibold">
                    {b.status}
                  </span>
                </div>
                <p className="text-xs text-secondary-theme">
                  {b.date} at {b.timeSlot} • Table #{b.tableNumber} • {b.guests} Guests •{' '}
                  {b.customerEmail} {b.customerPhone ? `• ${b.customerPhone}` : ''}
                </p>
                {b.specialRequests && (
                  <p className="text-xs text-muted-theme italic">Request: {b.specialRequests}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'Pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(b._id, 'Confirmed')}
                      className="px-3 py-1.5 rounded-full bg-[#89927A] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(b._id, 'Rejected')}
                      className="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </>
                )}

                {['Pending', 'Confirmed'].includes(b.status) && (
                  <button
                    type="button"
                    onClick={() => updateStatus(b._id, 'Seated')}
                    className="px-3 py-1.5 rounded-full bg-[#C56E52] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Armchair className="w-3.5 h-3.5" /> Seat Guests
                  </button>
                )}

                {b.status === 'Seated' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(b._id, 'Completed')}
                    className="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete & Release Table
                  </button>
                )}

                {['Pending', 'Confirmed'].includes(b.status) && (
                  <button
                    type="button"
                    onClick={() => updateStatus(b._id, 'Cancelled')}
                    className="px-3 py-1.5 rounded-full border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
