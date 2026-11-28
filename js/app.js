// Router a vykreslení stránek (informační architektura – kap. 4).
// Trasy: #/zavody, #/tip/:id, #/moje-tipy, #/pravidla

import { DRIVERS, RACES, getRace, getDriver, getResult, raceStatus } from './data.js';
import { getTips, getTip, saveTip } from './storage.js';
import { scoreTip, validateTip, MAX_POINTS, POINTS } from './scoring.js';
import { getVariant, startTimer, registerAttempt, finishTimer, isDebug, RESULTS_FORM_URL } from './ab.js';

const main = document.getElementById('main');
const POSITIONS = ['p1', 'p2', 'p3'];
const variant = getVariant();

const driverName = (id) => getDriver(id)?.name ?? '—';
const pointsLabel = (n) => (n === 1 ? '1 bod' : n >= 2 && n <= 4 ? `${n} body` : `${n} bodů`);

// ---------- Stránka: Závody ----------
function renderRaces() {
  startTimer();
  const tips = getTips();

  const items = RACES.map((race) => {
    const status = raceStatus(race.id);
    const tipped = Boolean(tips[race.id]);
    const meta = `${race.round}. kolo · ${race.place}`;
    const badges = `
      <span class="badge badge--${status === 'vyhodnoceno' ? 'done' : 'open'}">${status}</span>
      ${tipped ? '<span class="badge badge--tip">tipnuto</span>' : ''}`;

    return variant === 'A'
      ? `<li class="race-card">
           <a href="#/tip/${race.id}">
             <span class="race-card__meta">${meta}</span>
             <span class="race-card__name">${race.name}</span>
             <span class="race-card__badges">${badges}</span>
           </a>
         </li>`
      : `<li class="race-row">
           <a href="#/tip/${race.id}">
             <span class="race-row__round">${race.round}.</span>
             <span class="race-row__name">${race.name}</span>
             <span class="race-row__place">${race.place}</span>
             <span class="race-row__badges">${badges}</span>
           </a>
         </li>`;
  }).join('');

  return {
    title: 'F1 Predictor – tipování závodů Formule 1',
    html: `
      <h1 tabindex="-1">Tipni si pódium příští Grand Prix.</h1>
      <p class="lead">Vyber závod, zvol první tři jezdce a zjisti, kolik bodů získáš.</p>
      <ul class="${variant === 'A' ? 'race-cards' : 'race-list'}" aria-label="Závody sezóny">${items}</ul>`,
  };
}

// ---------- Stránka: Tip na závod ----------
function renderTip(raceId) {
  const race = getRace(raceId);
  if (!race) {
    return {
      title: 'Závod nenalezen – F1 Predictor',
      html: `<h1 tabindex="-1">Závod nebyl nalezen</h1>
             <p>Odkaz je neplatný nebo závod v ukázkových datech neexistuje.</p>
             <a class="btn" href="#/zavody">Vybrat závod</a>`,
    };
  }

  const tip = getTip(raceId) ?? {};
  const options = (selected) =>
    `<option value="">— vyber jezdce —</option>` +
    DRIVERS.map((d) => `<option value="${d.id}"${d.id === selected ? ' selected' : ''}>${d.name}</option>`).join('');

  const fields = POSITIONS.map((pos, i) => `
    <div class="field">
      <label for="${pos}">${i + 1}. místo <span class="req" aria-hidden="true">*</span></label>
      <select id="${pos}" name="${pos}" required aria-describedby="${pos}-error">${options(tip[pos])}</select>
      <p class="field-error" id="${pos}-error"></p>
    </div>`).join('');

  return {
    title: `Tip: ${race.name} – F1 Predictor`,
    html: `
      <p class="breadcrumb"><a href="#/zavody">← Závody</a></p>
      <h1 tabindex="-1">${race.name}</h1>
      <p class="lead">${race.round}. kolo · ${race.place} · stav: ${raceStatus(race.id)}</p>
      <form id="tip-form" class="tip-form" novalidate>
        <fieldset>
          <legend>Tvůj tip</legend>
          <p class="hint">Každého jezdce vyber právě jednou. Pole označená * jsou povinná.</p>
          ${fields}
        </fieldset>
        <div id="form-message" class="form-message" role="status" aria-live="polite"></div>
        <button class="btn" type="submit">${tip.p1 ? 'Uložit změny' : 'Uložit tip'}</button>
      </form>
      <div id="tip-feedback"></div>`,
    afterRender: () => bindTipForm(race),
  };
}

function bindTipForm(race) {
  const form = document.getElementById('tip-form');
  const message = document.getElementById('form-message');
  const feedback = document.getElementById('tip-feedback');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    registerAttempt();

    const tip = Object.fromEntries(POSITIONS.map((p) => [p, form.elements[p].value]));
    const errors = validateTip(tip);

    // reset chybových stavů
    POSITIONS.forEach((p) => {
      form.elements[p].removeAttribute('aria-invalid');
      document.getElementById(`${p}-error`).textContent = '';
    });
    message.className = 'form-message';
    feedback.innerHTML = '';

    if (errors.length) {
      errors.forEach(({ field, message: msg }) => {
        form.elements[field].setAttribute('aria-invalid', 'true');
        document.getElementById(`${field}-error`).textContent = msg;
      });
      message.classList.add('form-message--error');
      message.textContent = `Chyba: ${errors[0].message}`;
      form.elements[errors[0].field].focus();
      return;
    }

    if (!saveTip(race.id, tip)) {
      message.classList.add('form-message--error');
      message.textContent = 'Chyba: tip se nepodařilo uložit. Prohlížeč pravděpodobně blokuje ukládání dat.';
      return;
    }

    message.classList.add('form-message--ok');
    message.textContent = 'Tip je uložený v tomto prohlížeči.';
    form.querySelector('button[type="submit"]').textContent = 'Uložit změny';

    const result = getResult(race.id);
    if (result) {
      const { total } = scoreTip(tip, result);
      feedback.innerHTML = `<p class="score-box">Závod už je vyhodnocený: za tento tip máš <strong>${pointsLabel(total)}</strong> z ${MAX_POINTS}.</p>`;
    }

    const ab = finishTimer(race.id);
    if (ab) {
      feedback.insertAdjacentHTML('beforeend', `
        <section class="ab-box" aria-labelledby="ab-title">
          <h2 id="ab-title">Děkujeme – test je dokončený</h2>
          <dl>
            <dt>Varianta</dt><dd>${ab.variant}</dd>
            <dt>Čas</dt><dd>${ab.seconds.toLocaleString('cs-CZ')} s</dd>
            <dt>Pokusy o odeslání</dt><dd>${ab.attempts}</dd>
            <dt>Závod</dt><dd>${race.name}</dd>
          </dl>
          <a class="btn btn--secondary" href="${RESULTS_FORM_URL}" target="_blank" rel="noopener">Zapsat výsledek do formuláře</a>
        </section>`);
    }
  });
}

// ---------- Stránka: Moje tipy ----------
function renderMyTips() {
  const tips = getTips();
  const rows = RACES.filter((r) => tips[r.id]);

  if (!rows.length) {
    return {
      title: 'Moje tipy – F1 Predictor',
      html: `<h1 tabindex="-1">Moje tipy</h1>
             <div class="empty"><p>Zatím nemáš žádný tip. Vyber závod a začni.</p>
             <a class="btn" href="#/zavody">Vybrat závod</a></div>`,
    };
  }

  let sum = 0;
  const items = rows.map((race) => {
    const tip = tips[race.id];
    const result = getResult(race.id);
    let pointsHtml = '<span class="muted">čeká na výsledky</span>';
    if (result) {
      const { total } = scoreTip(tip, result);
      sum += total;
      pointsHtml = `<strong>${pointsLabel(total)}</strong>`;
    }
    return `<tr>
      <th scope="row">${race.name}</th>
      <td>${POSITIONS.map((p, i) => `${i + 1}. ${driverName(tip[p])}`).join('<br>')}</td>
      <td>${pointsHtml}</td>
      <td><a href="#/tip/${race.id}">Upravit tip<span class="visually-hidden"> – ${race.name}</span></a></td>
    </tr>`;
  }).join('');

  return {
    title: 'Moje tipy – F1 Predictor',
    html: `
      <h1 tabindex="-1">Moje tipy</h1>
      <p class="lead">Celkem za vyhodnocené závody: <strong>${pointsLabel(sum)}</strong></p>
      <div class="table-wrap">
        <table class="tips-table">
          <caption class="visually-hidden">Přehled uložených tipů</caption>
          <thead><tr><th scope="col">Závod</th><th scope="col">Tip</th><th scope="col">Body</th><th scope="col">Akce</th></tr></thead>
          <tbody>${items}</tbody>
        </table>
      </div>`,
  };
}

// ---------- Stránka: Pravidla ----------
function renderRules() {
  return {
    title: 'Pravidla – F1 Predictor',
    html: `
      <h1 tabindex="-1">Pravidla</h1>
      <p class="lead">U každého závodu tipuješ první tři místa. Každý tipovaný jezdec se hodnotí právě jednou.</p>
      <table class="rules-table">
        <thead><tr><th scope="col">Situace</th><th scope="col">Body</th></tr></thead>
        <tbody>
          <tr><td>Jezdec je na přesně tipovaném místě.</td><td>${pointsLabel(POINTS.exact)}</td></tr>
          <tr><td>Jezdec je v TOP 3, ale na jiném místě.</td><td>${pointsLabel(POINTS.inTop3)}</td></tr>
          <tr><td>Jezdec není v TOP 3.</td><td>${pointsLabel(POINTS.miss)}</td></tr>
        </tbody>
      </table>
      <p>Maximálně můžeš za jeden závod získat ${pointsLabel(MAX_POINTS)}.</p>
      <h2>Kde jsou moje tipy uložené?</h2>
      <p>Tipy se ukládají jen v tomto prohlížeči. Po vymazání dat prohlížeče zmizí.</p>
      <a class="btn" href="#/zavody">Vybrat závod</a>`,
  };
}

// ---------- Router ----------
function resolve() {
  const [, page = 'zavody', param] = location.hash.replace(/^#/, '').split('/');
  switch (page) {
    case 'zavody': return { route: 'zavody', view: renderRaces() };
    case 'tip': return { route: 'zavody', view: renderTip(param) };
    case 'moje-tipy': return { route: 'moje-tipy', view: renderMyTips() };
    case 'pravidla': return { route: 'pravidla', view: renderRules() };
    default: return { route: null, view: {
      title: 'Stránka nenalezena – F1 Predictor',
      html: `<h1 tabindex="-1">Stránka nenalezena</h1><a class="btn" href="#/zavody">Vybrat závod</a>`,
    } };
  }
}

let firstRender = true;

function render() {
  const { route, view } = resolve();
  main.innerHTML = view.html;
  document.title = view.title;
  view.afterRender?.();

  document.querySelectorAll('.main-nav a').forEach((a) => {
    if (a.dataset.route === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  closeMenu();

  // Přesun fokusu na nadpis kvůli čtečkám obrazovky (ne při prvním načtení)
  if (!firstRender) main.querySelector('h1')?.focus();
  firstRender = false;
  window.scrollTo(0, 0);
}

// ---------- Mobilní menu ----------
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('main-nav');

function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
  nav.classList.remove('is-open');
}

toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); toggle.focus(); }
});

// ---------- Start ----------
if (isDebug()) {
  const info = document.getElementById('debug-info');
  info.hidden = false;
  info.textContent = `Varianta A/B: ${variant}`;
}

if (!location.hash) history.replaceState(null, '', `${location.search}#/zavody`);
window.addEventListener('hashchange', render);
render();
