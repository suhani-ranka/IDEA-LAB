import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Users,
  CheckCircle2,
  Search,
  AlertCircle,
  Sparkles,
  Armchair,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const TIME_SLOTS = ['12:30', '13:30', '14:30', '18:30', '19:30', '20:30', '21:30', '22:15'];

function getTodayDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function BookTablePage() {
  const { customer, customerToken } = useAuth();
  const { socket } = useSocket();

  const [date, setDate] = useState(getTodayDate());
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [guests, setGuests] = useState(2);
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [loadingTables, setLoadingTables] = useState(false);

  const [guestForm, setGuestForm] = useState({
    customerName: customer?.name || '',
    customerEmail: customer?.email || '',
    customerPhone: customer?.phone || '',
    specialRequests: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // Booking status checker
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    if (customer) {
      setGuestForm((prev) => ({
        ...prev,
        customerName: prev.customerName || customer.name || '',
        customerEmail: prev.customerEmail || customer.email || '',
        customerPhone: prev.customerPhone || customer.phone || '',
      }));
    }
  }, [customer]);

  const checkAvailability = async () => {
    setLoadingTables(true);
    setError('');
    try {
      const res = await apiRequest(
        `/api/tables/availability?date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlot)}&guests=${guests}`
      );
      setTables(res.tables || []);
      if (selectedTable) {
        const stillOk = (res.tables || []).find(
          (t) => t._id === selectedTable._id && t.isAvailableForSlot
        );
        if (!stillOk) setSelectedTable(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTables(false);
    }
  };

  useEffect(() => {
    checkAvailability();
  }, [date, timeSlot, guests]);

  useEffect(() => {
    if (!socket) return;
    socket.on('booking:updated', checkAvailability);
    socket.on('table:updated', checkAvailability);
    return () => {
      socket.off('booking:updated', checkAvailability);
      socket.off('table:updated', checkAvailability);
    };
  }, [socket, date, timeSlot, guests]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedTable) {
      setError('Please select an available table from the floor layout.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/bookings', {
        method: 'POST',
        token: customerToken,
        body: {
          ...guestForm,
          tableId: selectedTable._id,
          date,
          timeSlot,
          guests: Number(guests),
        },
      });
      setConfirmedBooking(res.booking);
      checkAvailability();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await apiRequest(`/api/bookings/status/${encodeURIComponent(lookupCode.trim())}`);
      setLookupResult(res.booking);
    } catch (err) {
      setLookupError(err.message);
    }
  };

  const availableCount = tables.filter((t) => t.isAvailableForSlot).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Smart Reservations
          </p>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold mt-1">
            Book Your Table
          </h1>
          <p className="text-sm text-secondary-theme mt-2">
            Real-time slot verification prevents double-booking. Instant confirmation ID generated.
          </p>
        </div>

        {/* Quick Status Lookup */}
        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-theme absolute left-3 top-3" />
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Check Booking ID (e.g. DNZ-1024)"
              className="pl-9 pr-3 py-2.5 rounded-full theme-card text-xs sm:text-sm w-56 sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-full theme-surface font-semibold text-xs sm:text-sm hover:bg-[#C56E52] hover:text-white transition"
          >
            Check
          </button>
        </form>
      </div>

      {/* Status Lookup Result */}
      {(lookupResult || lookupError) && (
        <div className="mb-8 theme-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-chat-in">
          {lookupError ? (
            <p className="text-sm text-rose-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {lookupError}
            </p>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#C56E52]">{lookupResult.bookingCode}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold theme-surface">
                  {lookupResult.status}
                </span>
              </div>
              <p className="text-sm text-secondary-theme">
                {lookupResult.customerName} • Table #{lookupResult.tableNumber} •{' '}
                {lookupResult.date} at {lookupResult.timeSlot} ({lookupResult.guests} guests)
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setLookupResult(null);
              setLookupError('');
            }}
            className="text-xs text-muted-theme hover:underline self-start sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {confirmedBooking ? (
        <div className="max-w-xl mx-auto theme-card rounded-3xl p-8 sm:p-10 text-center space-y-5 animate-chat-in">
          <div className="w-16 h-16 rounded-full bg-[#89927A]/20 text-[#89927A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Reservation Confirmed
          </p>
          <h2 className="font-serif-display text-3xl font-bold">
            See You Soon, {confirmedBooking.customerName}!
          </h2>
          <div className="theme-surface rounded-2xl p-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-theme">Booking ID</span>
              <span className="font-bold text-[#C56E52] text-base">{confirmedBooking.bookingCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-theme">Table Assigned</span>
              <span className="font-semibold">Table #{confirmedBooking.tableNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-theme">Date & Time</span>
              <span className="font-semibold">
                {confirmedBooking.date} at {confirmedBooking.timeSlot}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-theme">Party Size</span>
              <span className="font-semibold">{confirmedBooking.guests} Guests</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="btn-terracotta px-6 py-3 rounded-full text-sm font-semibold"
            >
              Book Another Table
            </button>
            <Link
              to="/menu"
              className="px-6 py-3 rounded-full border theme-border text-sm font-semibold hover:border-[#C56E52]"
            >
              Explore Menu
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Step 1 & 2: Slot & Table Selector */}
          <div className="lg:col-span-7 space-y-6">
            <div className="theme-card rounded-3xl p-6 space-y-5">
              <h2 className="font-serif-display text-xl font-bold flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#C56E52]" /> 1. Choose Date, Slot & Guests
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-theme block mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    min={getTodayDate()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-theme block mb-1.5">
                    Number of Guests
                  </label>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#C56E52]" />
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-theme block mb-2">
                  Time Slot
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1 ${
                        timeSlot === slot
                          ? 'bg-[#C56E52] text-white shadow-sm'
                          : 'theme-surface hover:bg-[#C56E52]/15'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" /> {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Available Tables Grid */}
            <div className="theme-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-xl font-bold flex items-center gap-2">
                  <Armchair className="w-5 h-5 text-[#C56E52]" /> 2. Select an Available Table
                </h2>
                <span className="text-xs font-semibold px-3 py-1 rounded-full theme-surface text-[#89927A]">
                  {availableCount} Available
                </span>
              </div>

              {loadingTables ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-24 rounded-2xl theme-surface animate-pulse" />
                  ))}
                </div>
              ) : availableCount === 0 ? (
                <div className="theme-surface rounded-2xl p-6 text-center space-y-3">
                  <p className="font-semibold">All suitable tables are booked for {timeSlot}.</p>
                  <p className="text-xs text-secondary-theme">
                    Try another slot or join our live digital queue with AI wait-time tracking.
                  </p>
                  <Link
                    to="/queue"
                    className="btn-terracotta inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold"
                  >
                    Join Live Queue
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {tables.map((t) => {
                    const isSelected = selectedTable?._id === t._id;
                    const disabled = !t.isAvailableForSlot;

                    return (
                      <button
                        key={t._id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedTable(t)}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? 'bg-[#C56E52] text-white border-[#C56E52] shadow-md scale-[1.02]'
                            : disabled
                              ? 'theme-surface opacity-50 cursor-not-allowed theme-border'
                              : 'theme-elevated hover:border-[#C56E52]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-serif-display font-bold text-lg">
                            Table #{t.tableNumber}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-black/10">
                            {t.capacity} Seats
                          </span>
                        </div>
                        <p
                          className={`text-xs mt-1 ${
                            isSelected ? 'text-white/90' : 'text-muted-theme'
                          }`}
                        >
                          {t.section}
                        </p>
                        {disabled && (
                          <p className="text-[11px] text-rose-500 mt-1.5 font-medium">
                            {t.unavailableReason}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Step 3: Guest Details & Confirmation */}
          <div className="lg:col-span-5">
            <form onSubmit={handleConfirmBooking} className="theme-card rounded-3xl p-6 sm:p-8 space-y-5 sticky top-24">
              <h2 className="font-serif-display text-2xl font-bold">3. Confirm Reservation</h2>

              <div className="theme-surface rounded-2xl p-4 text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-theme">Selected Slot</span>
                  <span className="font-semibold">
                    {date} • {timeSlot}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-theme">Guests</span>
                  <span className="font-semibold">{guests}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-theme">Table</span>
                  <span className="font-bold text-[#C56E52]">
                    {selectedTable
                      ? `Table #${selectedTable.tableNumber} (${selectedTable.section})`
                      : 'Select a table on left'}
                  </span>
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={guestForm.customerName}
                  onChange={(e) => setGuestForm({ ...guestForm, customerName: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={guestForm.customerEmail}
                  onChange={(e) => setGuestForm({ ...guestForm, customerEmail: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={guestForm.customerPhone}
                  onChange={(e) => setGuestForm({ ...guestForm, customerPhone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                />
                <textarea
                  rows="2"
                  placeholder="Special requests (occasion, seating, allergies)..."
                  value={guestForm.specialRequests}
                  onChange={(e) => setGuestForm({ ...guestForm, specialRequests: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedTable}
                className="btn-terracotta w-full py-3.5 rounded-full font-semibold text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Confirming Table...' : 'Confirm Reservation'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
