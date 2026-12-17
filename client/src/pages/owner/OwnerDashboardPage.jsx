import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Armchair,
  Users,
  Clock,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function OwnerDashboardPage() {
  const { ownerToken } = useAuth();
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = () => {
    if (!ownerToken) return;
    apiRequest('/api/owner/dashboard', { token: ownerToken })
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, [ownerToken]);

  useEffect(() => {
    if (!socket) return;
    const events = ['booking:updated', 'table:updated', 'queue:updated', 'waittime:updated'];
    events.forEach((ev) => socket.on(ev, loadDashboard));
    return () => events.forEach((ev) => socket.off(ev, loadDashboard));
  }, [socket, ownerToken]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl theme-card animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-3xl theme-card animate-pulse" />
      </div>
    );
  }

  const { stats, recentBookings, slotOverview, popularDishes, queuePreview } = data;

  const statCards = [
    {
      label: 'Total Bookings',
      value: stats.totalBookings,
      sub: `${stats.todaysReservations} active today`,
      icon: CalendarCheck,
      color: 'text-[#C56E52]',
    },
    {
      label: 'Available Tables',
      value: `${stats.availableTables} / ${stats.totalTables}`,
      sub: `${stats.occupiedTables} occupied • ${stats.reservedTables} reserved`,
      icon: Armchair,
      color: 'text-[#89927A]',
    },
    {
      label: 'Customers Waiting',
      value: stats.customersWaiting,
      sub: 'Live digital queue',
      icon: Users,
      color: 'text-[#A6533C]',
    },
    {
      label: 'AI Est. Wait Time',
      value: `${stats.estimatedWaitMinutes}m`,
      sub: stats.waitRangeText,
      icon: Clock,
      color: 'text-[#C56E52]',
    },
  ];

  return (
    <div className="space-y-8 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Live Operations
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
            Restaurant Owner Dashboard
          </h1>
        </div>
        <div className="flex gap-2">
          <Link to="/owner/queue" className="btn-terracotta px-4 py-2 rounded-full text-xs font-semibold">
            Manage Queue
          </Link>
          <Link to="/owner/tables" className="px-4 py-2 rounded-full theme-surface text-xs font-semibold">
            Floor Tables
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="theme-card rounded-2xl p-5 space-y-2 hover:-translate-y-0.5 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-theme">{card.label}</span>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <p className="font-serif-display text-3xl font-bold">{card.value}</p>
              <p className="text-xs text-secondary-theme">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 theme-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#C56E52]" /> Booking Overview by Time Slot
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={slotOverview}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="timeSlot" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="bookings" name="Bookings" fill="#C56E52" radius={[8, 8, 0, 0]} />
                <Bar dataKey="guests" name="Guests" fill="#89927A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Popular Dishes */}
        <div className="lg:col-span-5 theme-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-bold">Top Ordered Dishes</h2>
            <Link to="/owner/menu" className="text-xs font-semibold text-[#C56E52] hover:underline">
              Edit Menu
            </Link>
          </div>
          <div className="space-y-3">
            {popularDishes.map((dish) => (
              <div key={dish._id} className="flex items-center justify-between gap-3 p-3 rounded-xl theme-surface">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{dish.name}</p>
                  <p className="text-xs text-muted-theme">
                    {dish.category} • ₹{dish.price}
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#C56E52]/15 text-[#C56E52] shrink-0">
                  {dish.orderCount} orders
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings & Live Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 theme-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-bold">Recent Bookings</h2>
            <Link to="/owner/bookings" className="text-xs font-semibold text-[#C56E52] inline-flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentBookings.map((b) => (
              <div key={b._id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl theme-elevated text-sm">
                <div>
                  <p className="font-semibold">
                    {b.customerName}{' '}
                    <span className="text-xs font-bold text-[#C56E52]">({b.bookingCode})</span>
                  </p>
                  <p className="text-xs text-muted-theme">
                    {b.date} at {b.timeSlot} • Table #{b.tableNumber} • {b.guests} guests
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full theme-surface text-xs font-semibold">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 theme-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-bold">Live Queue Preview</h2>
            <Link to="/owner/queue" className="text-xs font-semibold text-[#C56E52] inline-flex items-center gap-1">
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {queuePreview.length === 0 ? (
            <p className="text-sm text-muted-theme py-6 text-center">No parties waiting right now.</p>
          ) : (
            <div className="space-y-2.5">
              {queuePreview.map((q) => (
                <div key={q._id} className="flex items-center justify-between p-3.5 rounded-2xl theme-elevated text-sm">
                  <div>
                    <p className="font-semibold">
                      #{q.position} {q.queueNumber} • {q.customerName}
                    </p>
                    <p className="text-xs text-muted-theme">
                      Party of {q.partySize} • ~{q.estimatedWaitMinutes}m wait
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full theme-surface text-xs font-semibold">
                    {q.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
