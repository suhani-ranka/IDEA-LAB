import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  Clock,
  Flame,
  Star,
  Sparkles,
  CalendarCheck,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import DishImage from '../components/DishImage';
import DishCard from '../components/DishCard';

export default function FoodDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { customer, toggleFavorite } = useAuth();
  const [dish, setDish] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/menu/${id}`)
      .then((res) => {
        setDish(res.item);
        setSimilar(res.similarDishes || []);
      })
      .catch(() => setDish(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="theme-card rounded-3xl h-96 animate-pulse" />
      </div>
    );
  }

  if (!dish) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif-display text-3xl font-bold">Dish Not Found</h1>
        <Link to="/menu" className="btn-terracotta px-6 py-3 rounded-full text-sm font-semibold inline-block">
          Back to Menu
        </Link>
      </div>
    );
  }

  const isFavorite = customer?.favoriteDishes?.some(
    (fav) => String(fav._id || fav) === String(dish._id)
  );

  const handleFavorite = async () => {
    const res = await toggleFavorite(dish._id);
    if (res?.requiresLogin) {
      navigate('/auth', { state: { message: 'Sign in to add dishes to your favorites.' } });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-page-in">
      <Link
        to="/menu"
        className="inline-flex items-center gap-2 text-sm font-semibold text-secondary-theme hover:text-[#C56E52] mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Digital Menu
      </Link>

      <div className="theme-card rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[440px]">
          <DishImage
            src={dish.imageUrl}
            alt={dish.name}
            category={dish.category}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full theme-surface text-xs font-semibold">
                {dish.category}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  dish.isVeg
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
              </span>
              {dish.isAvailable ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#89927A]/15 text-[#89927A] text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Available Today
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/15 text-rose-600 text-xs font-semibold">
                  <XCircle className="w-3.5 h-3.5" /> Sold Out
                </span>
              )}
            </div>

            <div className="flex items-start justify-between gap-4">
              <h1 className="font-serif-display text-3xl sm:text-4xl font-bold">{dish.name}</h1>
              <span className="text-2xl sm:text-3xl font-bold text-[#C56E52] shrink-0">
                ₹{dish.price}
              </span>
            </div>

            <p className="text-base text-secondary-theme leading-relaxed">{dish.description}</p>

            {/* Quick metadata */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="theme-surface rounded-2xl p-3 text-center">
                <Clock className="w-4 h-4 text-[#C56E52] mx-auto mb-1" />
                <p className="text-xs text-muted-theme">Prep Time</p>
                <p className="text-sm font-bold">{dish.prepTimeMinutes} mins</p>
              </div>
              <div className="theme-surface rounded-2xl p-3 text-center">
                <Flame className="w-4 h-4 text-[#C56E52] mx-auto mb-1" />
                <p className="text-xs text-muted-theme">Spice Level</p>
                <p className="text-sm font-bold">{dish.spiceLevel}</p>
              </div>
              <div className="theme-surface rounded-2xl p-3 text-center">
                <Star className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                <p className="text-xs text-muted-theme">Rating</p>
                <p className="text-sm font-bold">{Number(dish.rating).toFixed(1)} / 5</p>
              </div>
            </div>

            {dish.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {dish.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full border theme-border text-xs text-muted-theme"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-4 border-t theme-border">
            <button
              type="button"
              onClick={handleFavorite}
              className={`flex-1 py-3 px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 border transition ${
                isFavorite
                  ? 'bg-[#C56E52]/15 border-[#C56E52] text-[#C56E52]'
                  : 'theme-border hover:border-[#C56E52]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#C56E52]' : ''}`} />
              {isFavorite ? 'Saved in Favorites' : 'Save to Wishlist'}
            </button>
            <Link
              to="/book"
              className="btn-terracotta flex-1 py-3 px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <CalendarCheck className="w-4 h-4" /> Book Table for This
            </Link>
          </div>
        </div>
      </div>

      {/* AI Similar & Complementary Dishes */}
      {similar.length > 0 && (
        <section className="mt-14">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="w-5 h-5 text-[#C56E52]" />
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">
              AI Recommended Pairings & Similar Dishes
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similar.map((item) => (
              <DishCard key={item._id} dish={item} reason={item.reason} matchScore={item.matchScore} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
