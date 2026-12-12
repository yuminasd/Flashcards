export type CardRating = 'review' | 'understood';
export type RatingsMap = Record<number, CardRating>;

const COOKIE_NAME = 'cpa_flashcard_ratings';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function loadRatingsFromCookie(): RatingsMap {
  if (typeof document === 'undefined') return {};
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  const prefix = `${COOKIE_NAME}=`;
  const entry = cookies.find((c) => c.startsWith(prefix));
  if (!entry) return {};

  const raw = decodeURIComponent(entry.slice(prefix.length)).trim();
  if (!raw) return {};

  const map: RatingsMap = {};
  for (const part of raw.split(',')) {
    const [idStr, code] = part.split(':');
    const id = Number(idStr);
    if (!Number.isInteger(id) || id <= 0) continue;
    if (code === 'u') map[id] = 'understood';
    else if (code === 'r') map[id] = 'review';
  }
  return map;
}

export function saveRatingsToCookie(ratings: RatingsMap): void {
  if (typeof document === 'undefined') return;
  const serialized = Object.entries(ratings)
    .filter(([, v]) => v === 'understood' || v === 'review')
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([id, v]) => `${id}:${v === 'understood' ? 'u' : 'r'}`)
    .join(',');

  if (!serialized) {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    return;
  }

  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(serialized)}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}
