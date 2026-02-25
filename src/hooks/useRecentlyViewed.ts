const STORAGE_KEY = 'kmercart-recently-viewed';
const MAX_IDS = 10;

export function getRecentlyViewedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(0, MAX_IDS) : [];
  } catch {
    return [];
  }
}

export function addRecentlyViewed(productId: string): void {
  if (typeof window === 'undefined' || !productId) return;
  try {
    let ids = getRecentlyViewedIds();
    ids = ids.filter((id) => id !== productId);
    ids.unshift(productId);
    ids = ids.slice(0, MAX_IDS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}
