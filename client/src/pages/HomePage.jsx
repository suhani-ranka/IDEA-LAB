import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Users,
  QrCode,
  Bot,
  Sparkles,
  Clock,
  MapPin,
  Phone,
  Mail,
  Star,
  ArrowRight,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import DishCard from '../components/DishCard';
import ScrollReveal from '../components/ScrollReveal';

export default function HomePage() {
  const { customerToken } = useAuth();
  const { socket } = useSocket();
  const [info, setInfo] = useState(null);
  const [liveWait, setLiveWait] = useState(null);
  const [featuredMenu, setFeaturedMenu] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [contactSent, setContactSent] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const loadHomeData = async () => {
    try {
      const [infoRes, menuRes, recRes, revRes] = await Promise.all([
        apiRequest('/api/restaurant/info'),
        apiRequest('/api/menu?popular=true&availableOnly=true'),
        apiRequest('/api/ai/recommendations?limit=4', { token: customerToken }),
        apiRequest('/api/feedback?limit=4'),
      ]);
      setInfo(infoRes.restaurant);
      setLiveWait(infoRes.liveWait);
      setFeaturedMenu((menuRes.items || []).slice(0, 6));
      setRecommended(recRes.items || []);
      setReviews(revRes.reviews || []);
    } catch {
      // Handled gracefully
    }
  };

  useEffect(() => {
    loadHomeData();
  }, [customerToken]);

  useEffect(() => {
    if (!socket) return;
    const refreshWait = () => {
      apiRequest('/api/ai/wait-time')
        .then(setLiveWait)
        .catch(() => {});
    };
    socket.on('waittime:updated', refreshWait);
    socket.on('queue:updated', refreshWait);
    return () => {
      socket.off('waittime:updated', refreshWait);
      socket.off('queue:updated', refreshWait);
    };
  }, [socket]);

  const quickCards = [
    {
      title: 'Book a Table',
      desc: 'Reserve your preferred table and time slot with instant confirmation.',
      icon: CalendarCheck,
      to: '/book',
      accent: 'from-[#C56E52] to-[#A6533C]',
    },
    {
      title: 'Live Queue',
      desc: 'Track your real-time queue position and AI-estimated waiting time.',
      icon: Users,
      to: '/queue',
      accent: 'from-[#89927A] to-[#6B745E]',
    },
    {
      title: 'Scan & Explore',
      desc: 'Access our contactless QR smart menu tailored to your table.',
      icon: QrCode,
      to: '/qr-menu/1',
      accent: 'from-[#A6533C] to-[#7A3B2A]',
    },
    {
      title: 'AI Dining Assistant',
      desc: 'Get personalized food picks, budget suggestions, and live help.',
      icon: Bot,
      onClick: () => window.dispatchEvent(new CustomEvent('dinezy:open-assistant')),
      accent: 'from-[#C56E52] to-[#89927A]',
    },
  ];

  return (
    <div className="animate-page-in">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full theme-surface border theme-border text-xs font-semibold text-[#A6533C] dark:text-[#E8B49B]">
                <Sparkles className="w-3.5 h-3.5 text-[#C56E52]" />
                <span>DINEZY • AI-Powered Single-Restaurant Dining</span>
              </div>

              <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
                Your Table. <br />
                <span className="text-[#C56E52]">Your Time.</span> <br />
                Your Taste.
              </h1>

              <p className="text-base sm:text-lg text-secondary-theme max-w-xl leading-relaxed">
                Discover delicious food, reserve your table and experience smarter dining powered by AI.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/book"
                  className="btn-terracotta px-7 py-3.5 rounded-full font-semibold text-sm sm:text-base inline-flex items-center gap-2"
                >
                  Book a Table <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/menu"
                  className="px-7 py-3.5 rounded-full font-semibold text-sm sm:text-base border border-[#C56E52]/40 hover:bg-[#C56E52]/10 transition inline-flex items-center gap-2"
                >
                  Explore Menu
                </Link>
              </div>

              {/* Live AI Telemetry Strip */}
              <div className="pt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                <div className="flex items-center gap-2 px-4 py-2 rounded-2xl theme-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-medium">
                    Live AI Wait:{' '}
                    <strong className="text-[#C56E52]">
                      {liveWait ? liveWait.rangeText : 'Checking...'}
                    </strong>
                  </span>
                </div>
                {liveWait?.breakdown && (
                  <div className="flex items-center gap-2 px-4 py-2 rounded-2xl theme-surface text-secondary-theme">
                    <Clock className="w-4 h-4 text-[#89927A]" />
                    <span>
                      <strong>{liveWait.breakdown.availableTables}</strong> tables open now
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border theme-border aspect-[4/3]">
                <img
                  src="/images/hero-dining.jpg"
                  alt="DINEZY Artisanal Dining Table"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#211B18]/75 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-[#E8B49B] font-semibold">
                      Chef’s Table & Courtyard
                    </p>
                    <p className="font-serif-display text-xl sm:text-2xl font-semibold">
                      Contemporary Indian & Wood-Fired Bistro
                    </p>
                  </div>
                </div>
              </div>

              {/* Subtle floating AI badge */}
              <div className="hidden sm:flex absolute -bottom-5 -left-5 theme-card rounded-2xl p-3.5 items-center gap-3 animate-float-slow">
                <div className="w-10 h-10 rounded-xl bg-[#C56E52]/15 text-[#C56E52] flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold">Smart Table & Queue Sync</p>
                  <p className="text-[11px] text-muted-theme">Zero double-bookings • Live wait AI</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {quickCards.map((card, i) => {
            const Icon = card.icon;
            const inner = (
              <div className="theme-card rounded-2xl p-6 h-full flex flex-col justify-between group hover:-translate-y-1 transition-all duration-300 cursor-pointer text-left">
                <div>
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-md mb-4 group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif-display font-bold text-xl mb-1.5 group-hover:text-[#C56E52] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-sm text-secondary-theme leading-relaxed">{card.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#C56E52]">
                  Open <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            );

            return (
              <ScrollReveal key={card.title} delay={i * 70}>
                {card.to ? (
                  <Link to={card.to} className="block h-full">
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={card.onClick} className="w-full h-full">
                    {inner}
                  </button>
                )}
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* FEATURED MENU */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
                Culinary Highlights
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
                Featured Menu
              </h2>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C56E52] hover:underline"
            >
              View Full Menu <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredMenu.map((dish, idx) => (
            <ScrollReveal key={dish._id} delay={idx * 50}>
              <DishCard dish={dish} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* RECOMMENDED FOR YOU */}
      <section className="theme-surface py-16 border-y theme-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#89927A] font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-[#C56E52]" /> AI Taste Engine
                </div>
                <h2 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
                  Recommended For You
                </h2>
              </div>
              <Link
                to="/recommendations"
                className="btn-terracotta px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 self-start sm:self-auto"
              >
                Customize Preferences <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recommended.map((dish, idx) => (
              <ScrollReveal key={dish._id} delay={idx * 60}>
                <DishCard dish={dish} reason={dish.reason} matchScore={dish.matchScore} compact />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW DINEZY WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
              Seamless Hospitality
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
              How DINEZY Works
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Reserve or Join Queue',
              desc: 'Pick an available table for your preferred time slot, or join the live queue with AI wait predictions.',
            },
            {
              step: '02',
              title: 'Scan Table QR Menu',
              desc: 'Seated at your table? Scan the unique table QR code for instant digital menu access with zero login.',
            },
            {
              step: '03',
              title: 'Discover with AI',
              desc: 'Ask the AI Dining Assistant for dishes under ₹300, vegetarian pairings, or chef specials.',
            },
            {
              step: '04',
              title: 'Dine & Share Feedback',
              desc: 'Enjoy effortless dining and leave a quick review analyzed by our AI to elevate every visit.',
            },
          ].map((item, i) => (
            <ScrollReveal key={item.step} delay={i * 75}>
              <div className="theme-card rounded-2xl p-6 h-full relative">
                <span className="font-serif-display text-4xl font-bold text-[#C56E52]/25 block mb-3">
                  {item.step}
                </span>
                <h3 className="font-serif-display font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-secondary-theme leading-relaxed">{item.desc}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* RESTAURANT INTRO & OPENING HOURS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ScrollReveal>
          <div className="theme-card rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-2">
            <div className="relative min-h-[280px]">
              <img
                src="/images/interior-bistro.jpg"
                alt="DINEZY Warm Terracotta Restaurant Interior"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8 sm:p-12 flex flex-col justify-center space-y-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
                Our Story & Hours
              </p>
              <h2 className="font-serif-display text-3xl font-bold">
                {info?.name || 'DINEZY Kitchen & Dining'}
              </h2>
              <p className="text-sm sm:text-base text-secondary-theme leading-relaxed">
                {info?.description ||
                  'Warm earthy textures, wood-fired culinary craftsmanship, and intelligent table & queue technology designed to respect your time.'}
              </p>
              <div className="space-y-2.5 pt-2 border-t theme-border">
                {(info?.openingHours || []).map((oh) => (
                  <div key={oh.day} className="flex items-center justify-between text-sm">
                    <span className="font-medium">{oh.day}</span>
                    <span className="text-muted-theme">{oh.hours}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
                Guest Voices
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
                Customer Reviews
              </h2>
            </div>
            <Link
              to="/feedback"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C56E52] hover:underline"
            >
              Leave Feedback <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {reviews.map((rev, i) => (
            <ScrollReveal key={rev._id} delay={i * 60}>
              <div className="theme-card rounded-2xl p-5 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                      ))}
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded-full theme-surface text-muted-theme">
                      {rev.visitType}
                    </span>
                  </div>
                  <p className="text-sm text-secondary-theme leading-relaxed">“{rev.comment}”</p>
                </div>
                <p className="mt-4 pt-3 border-t theme-border text-xs font-semibold">
                  — {rev.customerName}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <ScrollReveal>
          <div className="theme-surface rounded-[2rem] p-8 sm:p-12 border theme-border grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
                Get In Touch
              </p>
              <h2 className="font-serif-display text-3xl font-bold">Visit or Contact DINEZY</h2>
              <p className="text-sm text-secondary-theme leading-relaxed">
                Planning a private celebration, dietary request, or group dining? Reach out to our host desk anytime.
              </p>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-[#C56E52]" />
                  <span>{info?.address || '42 Terracotta Courtyard, Indiranagar, Bengaluru'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#C56E52]" />
                  <span>{info?.phone || '+91 80 4128 7790'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-[#C56E52]" />
                  <span>{info?.email || 'hello@dinezy.in'}</span>
                </div>
              </div>
            </div>

            <div className="theme-card rounded-2xl p-6">
              {contactSent ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-[#89927A]" />
                  <h3 className="font-serif-display font-bold text-xl">Message Received</h3>
                  <p className="text-sm text-secondary-theme">
                    Thank you, {contactForm.name || 'Guest'}! Our hospitality desk will respond shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSent(false);
                      setContactForm({ name: '', email: '', message: '' });
                    }}
                    className="text-xs font-semibold text-[#C56E52] hover:underline"
                  >
                    Send another note
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setContactSent(true);
                  }}
                  className="space-y-4"
                >
                  <h3 className="font-serif-display font-bold text-lg">Send a Quick Inquiry</h3>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                  />
                  <textarea
                    rows="3"
                    required
                    placeholder="How can we make your dining special?"
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm focus:outline-none focus:ring-2 focus:ring-[#C56E52]"
                  />
                  <button
                    type="submit"
                    className="btn-terracotta w-full py-3 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2"
                  >
                    Send Message <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
