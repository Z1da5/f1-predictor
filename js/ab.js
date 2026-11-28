// A/B test (úvodní studie, kap. 12)
// - varianta A = karty, B = seznam; přidělí se náhodně a uloží do localStorage
// - čas: Date.now() při prvním zobrazení stránky Závody → při prvním úspěšném uložení tipu
// - ruční přepnutí pro moderátora: ?variant=A nebo ?variant=B, reset: ?reset=1

import { readJSON, writeJSON } from './storage.js';

// Doplňte odkaz na Google Form pro zápis výsledků (varianta, čas, pokusy, hodnocení 1–5).
export const RESULTS_FORM_URL = 'https://forms.gle/DOPLNIT';

const VARIANT_KEY = 'f1p_ab_variant';
const SESSION_KEY = 'f1p_ab_session'; // { startedAt, attempts, finished }

const params = new URLSearchParams(location.search);

export function resetTest() {
  try {
    localStorage.removeItem(VARIANT_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch { /* nic */ }
}

if (params.get('reset') === '1') resetTest();

/** @returns {'A'|'B'} */
export function getVariant() {
  const forced = params.get('variant')?.toUpperCase();
  if (forced === 'A' || forced === 'B') {
    writeJSON(VARIANT_KEY, forced);
    return forced;
  }
  const stored = readJSON(VARIANT_KEY, null);
  if (stored === 'A' || stored === 'B') return stored;
  const random = Math.random() < 0.5 ? 'A' : 'B';
  writeJSON(VARIANT_KEY, random);
  return random;
}

const getSession = () => readJSON(SESSION_KEY, null);
const setSession = (s) => writeJSON(SESSION_KEY, s);

/** Volá se při zobrazení stránky Závody – spustí měření jen jednou. */
export function startTimer() {
  if (!getSession()) setSession({ startedAt: Date.now(), attempts: 0, finished: null });
}

/** Volá se při každém odeslání formuláře (i neúspěšném). */
export function registerAttempt() {
  const s = getSession();
  if (s && !s.finished) setSession({ ...s, attempts: s.attempts + 1 });
}

/**
 * Volá se po úspěšném uložení tipu. Vrátí výsledek měření jen u prvního dokončení,
 * jinak null (další tipy už se do testu nepočítají).
 */
export function finishTimer(raceId) {
  const s = getSession();
  if (!s || s.finished) return null;
  const finished = {
    variant: getVariant(),
    raceId,
    seconds: Math.round((Date.now() - s.startedAt) / 100) / 10,
    attempts: s.attempts,
  };
  setSession({ ...s, finished });
  return finished;
}

export const isDebug = () => params.get('debug') === '1';
