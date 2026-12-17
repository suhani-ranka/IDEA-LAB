import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  Sun,
  Moon,
  Menu,
  X,
  User,
  CalendarCheck,
  LogOut,
  ShieldCheck,
  ChevronDown,
  QrCode,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { customer, owner, logoutCustomer } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Menu', to: '/menu' },
    { label: 'Book a Table', to: '/book' },
    { label: 'Live Queue', to: '/queue' },
    { label: 'AI Picks', to: '/recommendations' },
    { label: 'QR Menu', to: '/qr-menu/1' },
    { label: 'Feedback', to: '/feedback' },
  ];

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
      isActive
        ? 'bg-[#C56E52] text-white shadow-sm'
        : 'text-secondary-theme hover:text-[#C56E52] hover:bg-[#C56E52]/10'
    }`;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-[var(--bg-primary)]/90 border-b theme-border no-print transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-18 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C56E52] to-[#A6533C] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif-display font-bold text-xl tracking-wide block leading-none">
                DINEZY
              </span>
              <span className="text-[10px] tracking-[0.16em] uppercase text-muted-theme">
                Smart Dining
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light mode"
              className="w-9 h-9 rounded-full theme-surface flex items-center justify-center hover:ring-2 hover:ring-[#C56E52]/40 transition"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E8B49B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#382820]" />
              )}
            </button>

            <Link
              to={owner ? '/owner/dashboard' : '/owner/login'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border theme-border hover:border-[#C56E52] text-secondary-theme hover:text-[#C56E52] transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#89927A]" />
              {owner ? 'Owner Console' : 'Owner Login'}
            </Link>

            {customer ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full theme-surface hover:ring-2 hover:ring-[#C56E52]/30 transition text-sm font-medium"
                >
                  <span className="w-6 h-6 rounded-full bg-[#C56E52] text-white flex items-center justify-center text-xs font-bold">
                    {customer.name?.charAt(0)?.toUpperCase() || 'G'}
                  </span>
                  <span className="hidden md:inline max-w-[100px] truncate">{customer.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-muted-theme" />
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 rounded-2xl theme-card p-2 z-50 animate-chat-in"
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <div className="px-3 py-2 border-b theme-border mb-1">
                      <p className="text-xs font-semibold truncate">{customer.name}</p>
                      <p className="text-[11px] text-muted-theme truncate">{customer.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-[#C56E52]/10 transition"
                    >
                      <User className="w-4 h-4 text-[#C56E52]" /> My Profile
                    </Link>
                    <Link
                      to="/my-bookings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-[#C56E52]/10 transition"
                    >
                      <CalendarCheck className="w-4 h-4 text-[#C56E52]" /> My Bookings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logoutCustomer();
                        setUserMenuOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="btn-terracotta px-4 py-2 rounded-full text-sm font-semibold shadow-sm"
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden w-9 h-9 rounded-full theme-surface flex items-center justify-center"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden py-4 border-t theme-border space-y-2 animate-page-in">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-xl text-sm font-medium text-center ${
                      isActive ? 'bg-[#C56E52] text-white' : 'theme-surface'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="pt-2 flex items-center justify-between gap-2">
              <Link
                to="/qr-menu/1"
                onClick={() => setMobileOpen(false)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl theme-surface text-xs font-semibold"
              >
                <QrCode className="w-3.5 h-3.5 text-[#C56E52]" /> Scan & Explore
              </Link>
              <Link
                to={owner ? '/owner/dashboard' : '/owner/login'}
                onClick={() => setMobileOpen(false)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border theme-border text-xs font-semibold"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#89927A]" /> Owner Portal
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
