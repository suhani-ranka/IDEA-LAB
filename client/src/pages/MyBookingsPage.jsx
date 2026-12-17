import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Clock, Users, XCircle } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function MyBookingsPage() {
  const { customer, customerToken, loadingAuth } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = async () => {
    if (!customerToken) return;
    try {
      const res = await apiRequest('/api/bookings/my', { token: customerToken });
      setBookings(res.bookings || []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!loadingAuth && !customer) {
      navigate('/auth', { state: { from: '/my-bookings' } });
      return;
    }
    if (customerToken) loadBookings();
  }, [customer, customerToken, loadingAuth, navigate]);

  useEffect(() => {
    if (!socket) return;
    socket.on('booking:updated', loadBookings);
    return () => socket.off('booking:updated', loadBookings);
  }, [socket, customerToken]);

  const handleCancel = async (id) => {
    try {
      await apiRequest(`/api/bookings/${id}/cancel`, {
        method: 'PATCH',
        token: customerToken,
      });
      loadBookings();
    } catch {
      // ignore
    }
  };

  const upcoming = bookings.filter((b) => ['Pending', 'Confirmed', 'Seated'].includes(b.status));
  const previous = bookings.filter((b) => ['Completed', 'Cancelled', 'Rejected'].includes(b.status));

  const badgeClass = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-[#89927A]/20 text-[#89927A]';
      case 'Seated':
        return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300';
      case 'Pending':
        return 'bg-amber-500/20 text-amber-700 dark:text-amber-300';
      case 'Cancelled':
      case 'Rejected':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-300';
      default:
        return 'theme-surface text-muted-theme';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Reservation History
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
            My Table Bookings
          </h1>
        </div>
        <Link
          to="/book"
          className="btn-terracotta px-5 py-2.5 rounded-full text-sm font-semibold self-start"
        >
          + Book New Table
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 rounded-2xl theme-card animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Upcoming */}
          <section className="space-y-4">
            <h2 className="font-serif-display text-xl font-bold">
              Upcoming & Active ({upcoming.length})
            </h2>
            {upcoming.length === 0 ? (
              <div className="theme-card rounded-2xl p-8 text-center text-sm text-secondary-theme">
                No upcoming reservations. Reserve your table anytime!
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.map((b) => (
                  <div
                    key={b._id}
                    className="theme-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-[#C56E52]">{b.bookingCode}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass(b.status)}`}>
                          {b.status}
                        </span>
                      </div>
                      <p className="text-sm font-semibold flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <CalendarCheck className="w-4 h-4 text-[#C56E52]" /> {b.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-4 h-4 text-[#C56E52]" /> {b.timeSlot}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-4 h-4 text-[#C56E52]" /> {b.guests} Guests
                        </span>
                        <span>• Table #{b.tableNumber}</span>
                      </p>
                      {b.specialRequests && (
                        <p className="text-xs text-muted-theme">Note: {b.specialRequests}</p>
                      )}
                    </div>

                    {['Pending', 'Confirmed'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b._id)}
                        className="px-4 py-2 rounded-full border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-500/10 inline-flex items-center gap-1.5 self-start sm:self-center"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel Booking
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Previous */}
          <section className="space-y-4">
            <h2 className="font-serif-display text-xl font-bold">
              Past Reservations ({previous.length})
            </h2>
            {previous.length === 0 ? (
              <p className="text-sm text-muted-theme">No past bookings yet.</p>
            ) : (
              <div className="space-y-3">
                {previous.map((b) => (
                  <div
                    key={b._id}
                    className="theme-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 opacity-85"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{b.bookingCode}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass(b.status)}`}>
                          {b.status}
                        </span>
                      </div>
                      <p className="text-xs text-secondary-theme mt-1">
                        {b.date} at {b.timeSlot} • Table #{b.tableNumber} • {b.guests} Guests
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
