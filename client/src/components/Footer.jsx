import { Link } from 'react-router-dom';
import { UtensilsCrossed, MapPin, Phone, Mail, Clock, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="theme-surface border-t theme-border mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C56E52] to-[#A6533C] flex items-center justify-center text-white">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif-display font-bold text-xl">DINEZY</h3>
                <p className="text-xs text-muted-theme">Your Table. Your Time. Your Taste.</p>
              </div>
            </div>
            <p className="text-sm text-secondary-theme leading-relaxed">
              An AI-powered single-restaurant dining platform crafting effortless table reservations,
              live queue transparency, QR menus, and personalized culinary discovery.
            </p>
          </div>

          <div>
            <h4 className="font-serif-display font-semibold text-base mb-4">Guest Experience</h4>
            <ul className="space-y-2.5 text-sm text-secondary-theme">
              <li><Link to="/menu" className="hover:text-[#C56E52] transition">Explore Menu</Link></li>
              <li><Link to="/book" className="hover:text-[#C56E52] transition">Book a Table</Link></li>
              <li><Link to="/queue" className="hover:text-[#C56E52] transition">Live Queue Tracking</Link></li>
              <li><Link to="/recommendations" className="hover:text-[#C56E52] transition">AI Food Recommendations</Link></li>
              <li><Link to="/qr-menu/1" className="hover:text-[#C56E52] transition">QR Smart Menu</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif-display font-semibold text-base mb-4">Opening Hours</h4>
            <ul className="space-y-2.5 text-sm text-secondary-theme">
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#C56E52] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Mon – Thu</p>
                  <p className="text-xs text-muted-theme">12:00 PM – 11:00 PM</p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#C56E52] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Fri – Sat</p>
                  <p className="text-xs text-muted-theme">12:00 PM – 11:45 PM</p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#C56E52] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Sunday</p>
                  <p className="text-xs text-muted-theme">11:30 AM – 11:00 PM</p>
                </div>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif-display font-semibold text-base mb-4">Visit & Management</h4>
            <ul className="space-y-2.5 text-sm text-secondary-theme">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#C56E52] shrink-0 mt-0.5" />
                <span>42 Terracotta Courtyard, Indiranagar, Bengaluru</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#C56E52] shrink-0" />
                <span>+91 80 4128 7790</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C56E52] shrink-0" />
                <span>hello@dinezy.in</span>
              </li>
              <li className="pt-2">
                <Link
                  to="/owner/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C56E52] hover:underline"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Restaurant Owner Portal →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t theme-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-theme">
          <p>© {new Date().getFullYear()} DINEZY Kitchen & Dining. All rights reserved.</p>
          <p>Crafted with Modern Terracotta aesthetics & AI-driven hospitality.</p>
        </div>
      </div>
    </footer>
  );
}
