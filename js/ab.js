// A/B test (úvodní studie, kap. 12)
// - varianta A = karty, B = seznam; přidělí se náhodně a uloží do localStorage
// - čas: Date.now() při prvním zobrazení stránky Závody → při prvním úspěšném uložení tipu
// - ruční přepnutí pro moderátora: ?variant=A nebo ?variant=B, reset: ?reset=1

import { readJSON, writeJSON } from './storage.js';

// Google Form „F1 Predictor – výsledky A/B testu“ (zbytek otázek vyplní účastník sám).
const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfMGjFXdhXbqWUBZHAYVr_xHZvD8BwXovrGmR5rZCyLPh-5Ag/viewform';
const FORM_FIELDS = {
  variant: 'entry.1102084528',
  seconds: 'entry.1248985722',
  attempts: 'entry.883956925',
  device: 'entry.1319642808',
};

/** Odkaz na formulář s předvyplněnou variantou, časem, pokusy a zařízením. */
export function buildFormUrl({ variant, seconds, attempts }) {
  const device = window.matchMedia('(max-width: 767px)').matches ? 'Mobil' : 'Počítač';
  const params = new URLSearchParams({
    usp: 'pp_url',
    [FORM_FIELDS.variant]: variant,
    [FORM_FIELDS.seconds]: String(seconds).replace('.', ','),
    [FORM_FIELDS.attempts]: String(attempts),
    [FORM_FIELDS.device]: device,
  });
  return `${FORM_URL}?${params}`;
}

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
