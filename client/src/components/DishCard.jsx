import { Link, useNavigate } from 'react-router-dom';
import { Heart, Flame, Sparkles, Clock, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DishImage from './DishImage';

export default function DishCard({ dish, reason, matchScore, compact = false }) {
  const { customer, toggleFavorite } = useAuth();
  const navigate = useNavigate();

  const isFavorite = customer?.favoriteDishes?.some(
    (fav) => String(fav._id || fav) === String(dish._id)
  );

  const handleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleFavorite(dish._id);
    if (res?.requiresLogin) {
      navigate('/auth', { state: { message: 'Sign in to save dishes to your wishlist.' } });
    }
  };

  return (
    <Link
      to={`/menu/${dish._id}`}
      className="theme-card rounded-2xl overflow-hidden group flex flex-col hover:-translate-y-1 transition-all duration-300"
    >
      <div className={`relative overflow-hidden ${compact ? 'h-40' : 'h-52'}`}>
        <DishImage
          src={dish.imageUrl}
          alt={dish.name}
          category={dish.category}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-70" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold backdrop-blur-md flex items-center gap-1 ${
              dish.isVeg
                ? 'bg-emerald-950/75 text-emerald-200 border border-emerald-400/30'
                : 'bg-rose-950/75 text-rose-200 border border-rose-400/30'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${dish.isVeg ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            {dish.isVeg ? 'Veg' : 'Non-Veg'}
          </span>

          {dish.isChefSpecial && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#C56E52]/90 text-white flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Chef’s Pick
            </span>
          )}
        </div>

        {/* Favorite button */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-label="Toggle favorite dish"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md flex items-center justify-center text-white transition"
        >
          <Heart
            className={`w-4 h-4 transition ${isFavorite ? 'fill-[#E8B49B] text-[#E8B49B] scale-110' : 'text-white'}`}
          />
        </button>

        {/* Bottom rating & availability */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
          <span className="flex items-center gap-1 bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-full">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {Number(dish.rating || 4.7).toFixed(1)}
          </span>
          {!dish.isAvailable && (
            <span className="bg-red-900/90 text-red-100 px-2.5 py-0.5 rounded-full font-medium">
              Currently Unavailable
            </span>
          )}
          {matchScore && (
            <span className="bg-[#89927A]/95 text-white px-2.5 py-0.5 rounded-full font-semibold">
              {matchScore}% Match
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif-display font-semibold text-lg leading-snug group-hover:text-[#C56E52] transition-colors">
              {dish.name}
            </h3>
            <span className="font-bold text-base shrink-0 text-[#C56E52]">₹{dish.price}</span>
          </div>

          <p className="text-xs text-muted-theme mt-1 uppercase tracking-wider font-medium">
            {dish.category}
            {dish.spiceLevel && dish.spiceLevel !== 'None' ? ` • ${dish.spiceLevel} Spice` : ''}
          </p>

          <p className="text-sm text-secondary-theme mt-2 line-clamp-2 leading-relaxed">
            {dish.description}
          </p>

          {reason && (
            <div className="mt-2.5 px-2.5 py-1.5 rounded-lg theme-surface text-xs font-medium text-[#A6533C] dark:text-[#E8B49B] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{reason}</span>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t theme-border flex items-center justify-between text-xs text-muted-theme">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> {dish.prepTimeMinutes || 15} mins
          </span>
          {dish.isPopular && (
            <span className="flex items-center gap-1 text-[#C56E52] font-semibold">
              <Flame className="w-3.5 h-3.5" /> Popular
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
