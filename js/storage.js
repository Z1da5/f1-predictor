// Bezpečný přístup k localStorage (může být zakázané, plné nebo v anonymním okně).

const TIPS_KEY = 'f1p_tips_v1';

export function readJSON(key, fallback, store = localStorage) {
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value, store = localStorage) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** @returns {Record<string, {raceId:string,p1:string,p2:string,p3:string,updatedAt:string}>} */
export const getTips = () => readJSON(TIPS_KEY, {});

export const getTip = (raceId) => getTips()[raceId] ?? null;

/** Uloží tip; vrací false, když localStorage selže. */
export function saveTip(raceId, { p1, p2, p3 }) {
  const tips = getTips();
  tips[raceId] = { raceId, p1, p2, p3, updatedAt: new Date().toISOString() };
  return writeJSON(TIPS_KEY, tips);
}
