import { useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  Armchair,
  Users,
  Utensils,
  QrCode,
  Sparkles,
  LogOut,
  Sun,
  Moon,
  ExternalLink,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const OWNER_NAV = [
  { to: '/owner/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/owner/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/owner/tables', label: 'Tables', icon: Armchair },
  { to: '/owner/queue', label: 'Live Queue', icon: Users },
  { to: '/owner/menu', label: 'Menu Items', icon: Utensils },
  { to: '/owner/qr', label: 'QR Codes', icon: QrCode },
  { to: '/owner/feedback', label: 'AI Feedback', icon: Sparkles },
];

export default function OwnerLayout() {
  const { owner, loadingAuth, logoutOwner } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loadingAuth && !owner) {
      navigate('/owner/login');
    }
  }, [owner, loadingAuth, navigate]);

  if (loadingAuth || !owner) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-sm text-muted-theme">Loading Owner Console...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 theme-surface border-b lg:border-b-0 lg:border-r theme-border p-4 lg:p-6 flex flex-col justify-between shrink-0 no-print">
        <div>
          <div className="flex items-center justify-between lg:justify-start gap-3 mb-6">
            <Link to="/owner/dashboard" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C56E52] to-[#A6533C] text-white flex items-center justify-center shadow">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <span className="font-serif-display font-bold text-lg block leading-none">DINEZY</span>
                <span className="text-[10px] uppercase tracking-widest text-[#C56E52] font-bold">
                  Owner Console
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="lg:hidden w-9 h-9 rounded-full theme-card flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#E8B49B]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {OWNER_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `shrink-0 flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#C56E52] text-white shadow-sm'
                        : 'text-secondary-theme hover:bg-[#C56E52]/10 hover:text-[#C56E52]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block space-y-3 pt-6 border-t theme-border">
          <div className="px-2">
            <p className="text-xs font-bold truncate">{owner.name}</p>
            <p className="text-[11px] text-muted-theme truncate">{owner.email}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 py-2 rounded-xl theme-card text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#E8B49B]" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <Link
              to="/"
              className="flex-1 py-2 rounded-xl theme-card text-xs font-semibold flex items-center justify-center gap-1"
            >
              Site <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              logoutOwner();
              navigate('/owner/login');
            }}
            className="w-full py-2.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-10 max-w-7xl w-full mx-auto">
        <div className="flex lg:hidden items-center justify-between mb-4 pb-3 border-b theme-border no-print">
          <Link to="/" className="text-xs font-semibold text-[#C56E52] flex items-center gap-1">
            ← Customer Site
          </Link>
          <button
            type="button"
            onClick={() => {
              logoutOwner();
              navigate('/owner/login');
            }}
            className="text-xs font-semibold text-rose-500 flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
