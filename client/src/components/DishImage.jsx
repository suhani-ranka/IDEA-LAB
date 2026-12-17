import { useState } from 'react';
import { getCategoryFallbackImage, resolveImageUrl } from '../utils/api';

export default function DishImage({ src, alt, category = 'Main Course', className = '' }) {
  const [imgSrc, setImgSrc] = useState(() => resolveImageUrl(src, category));

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        const fallback = getCategoryFallbackImage(category);
        if (imgSrc !== fallback) setImgSrc(fallback);
      }}
      className={className}
    />
  );
}
