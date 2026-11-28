// A/B test (úvodní studie, kap. 12)
// - varianta A = karty, B = seznam; přidělí se náhodně a uloží do localStorage
// - čas: Date.now() při prvním zobrazení stránky Závody → při prvním úspěšném uložení tipu
// - ruční přepnutí pro moderátora: ?variant=A nebo ?variant=B, reset: ?reset=1

import { readJSON, writeJSON } from './storage.js';

// Výsledky se zapisují do Google Formu „F1 Predictor – výsledky A/B testu“ automaticky
// (POST na formResponse). Účastník formulář Googlu vůbec nevidí.
const FORM_RESPONSE_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfMGjFXdhXbqWUBZHAYVr_xHZvD8BwXovrGmR5rZCyLPh-5Ag/formResponse';
const FORM_FIELDS = {
  variant: 'entry.1102084528',  // A | B (povinné)
  seconds: 'entry.1248985722',  // čas v s (povinné)
  attempts: 'entry.883956925',  // počet pokusů
  device: 'entry.1319642808',   // Mobil | Počítač (povinné)
  wrongGp: 'entry.1837276560',  // Ano | Ne – zjistí aplikace sama
  ease: 'entry.978422343',      // 1–5
  note: 'entry.94152069',       // volný text
};
const PENDING_KEY = 'f1p_ab_pending';

const detectDevice = () => (window.matchMedia('(max-width: 767px)').matches ? 'Mobil' : 'Počítač');

function toFormData(result, survey = {}) {
  const fd = new FormData();
  fd.append(FORM_FIELDS.variant, result.variant);
  fd.append(FORM_FIELDS.seconds, String(result.seconds).replace('.', ','));
  fd.append(FORM_FIELDS.attempts, String(result.attempts));
  fd.append(FORM_FIELDS.device, result.device);
  if (result.wrongGp) fd.append(FORM_FIELDS.wrongGp, result.wrongGp);
  if (survey.ease) fd.append(FORM_FIELDS.ease, survey.ease);
  if (survey.note) fd.append(FORM_FIELDS.note, survey.note);
  return fd;
}

/**
 * Odešle výsledek do formuláře. Google nevrací CORS hlavičky, proto `no-cors`
 * (odpověď nejde přečíst – úspěch ověříme v záložce Odpovědi).
 */
export async function submitResult(result, survey) {
  writeJSON(PENDING_KEY, null);
  try {
    await fetch(FORM_RESPONSE_URL, { method: 'POST', mode: 'no-cors', body: toFormData(result, survey) });
    return true;
  } catch {
    return false;
  }
}

/** Pojistka: když účastník odejde bez dotazníku, odešle se aspoň měření (varianta, čas, pokusy). */
export function flushPending() {
  const pending = readJSON(PENDING_KEY, null);
  if (!pending) return;
  writeJSON(PENDING_KEY, null);
  const fd = toFormData(pending);
  if (!navigator.sendBeacon?.(FORM_RESPONSE_URL, fd)) {
    fetch(FORM_RESPONSE_URL, { method: 'POST', mode: 'no-cors', body: fd, keepalive: true }).catch(() => {});
  }
}

window.addEventListener('pagehide', flushPending);

const VARIANT_KEY = 'f1p_ab_variant';
const SESSION_KEY = 'f1p_ab_session'; // { startedAt, attempts, finished }

const params = new URLSearchParams(location.search);

export function resetTest() {
  try {
    localStorage.removeItem(VARIANT_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem('f1p_ab_pending');
  } catch { /* nic */ }
}

// Před resetem odeslat případné neodeslané měření předchozího účastníka
if (params.get('reset') === '1') { flushPending(); resetTest(); }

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

// Zadání úkolu pro účastníky A/B testu (úvodní studie, kap. 12, krok 2)
export const TASK = { raceId: 'ita', drivers: ['ver', 'nor', 'pia'] };

const getSession = () => readJSON(SESSION_KEY, null);
const setSession = (s) => writeJSON(SESSION_KEY, s);

/** Stav testu: 'new' (úkol ještě nezačal), 'running', 'done'. */
export function testState() {
  const s = getSession();
  if (!s) return 'new';
  return s.finished ? 'done' : 'running';
}

/** Spustí měření – volá se tlačítkem „Začít úkol“ (čtení zadání se nepočítá). */
export function startTimer() {
  if (!getSession()) setSession({ startedAt: Date.now(), attempts: 0, wrongGp: false, finished: null });
}

/** Zaznamená otevření závodu; jiné GP než v úkolu = chybná volba. */
export function registerRaceVisit(raceId) {
  const s = getSession();
  if (s && !s.finished && raceId !== TASK.raceId && !s.wrongGp) setSession({ ...s, wrongGp: true });
}

/** Volá se při každém odeslání formuláře tipu (i neúspěšném). */
export function registerAttempt() {
  const s = getSession();
  if (s && !s.finished) setSession({ ...s, attempts: s.attempts + 1 });
}

/**
 * Volá se po úspěšném uložení tipu. Test končí jen uložením tipu na závod z úkolu;
 * vrátí výsledek měření jednou, jinak null.
 */
export function finishTimer(raceId) {
  const s = getSession();
  if (!s || s.finished || raceId !== TASK.raceId) return null;
  const finished = {
    variant: getVariant(),
    raceId,
    seconds: Math.round((Date.now() - s.startedAt) / 100) / 10,
    attempts: s.attempts,
    wrongGp: s.wrongGp ? 'Ano' : 'Ne',
    device: detectDevice(),
  };
  setSession({ ...s, finished });
  writeJSON(PENDING_KEY, finished); // čeká na dotazník; při odchodu se odešle samo
  return finished;
}

export const isDebug = () => params.get('debug') === '1';
