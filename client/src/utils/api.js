const API_BASE = import.meta.env.VITE_API_URL || '';

export function resolveImageUrl(url, category = 'Main Course') {
  if (!url) return getCategoryFallbackImage(category);
  if (url.startsWith('/uploads') && API_BASE) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export function getCategoryFallbackImage(category) {
  switch (category) {
    case 'Starters':
      return '/images/starter-tikka.jpg';
    case 'Desserts':
      return '/images/dessert-tart.jpg';
    case 'Beverages':
      return '/images/beverage-spritz.jpg';
    default:
      return '/images/hero-dining.jpg';
  }
}

export async function apiRequest(path, { method = 'GET', body, token, isFormData = false } = {}) {
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
