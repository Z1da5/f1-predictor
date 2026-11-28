// Router a vykreslení stránek (informační architektura – kap. 4, wireframy – kap. 8).
// Trasy: #/zavody, #/tip/:id (Závody s vybraným závodem a formulářem), #/moje-tipy, #/pravidla

import { DRIVERS, RACES, getRace, getDriver, getResult, raceStatus, formatRound } from './data.js';
import { getTips, getTip, saveTip } from './storage.js';
import { scoreTip, validateTip, MAX_POINTS, POINTS } from './scoring.js';
import {
  getVariant, startTimer, registerAttempt, registerRaceVisit, finishTimer, testState, TASK,
  isDebug, submitResult, flushPending,
} from './ab.js';

const main = document.getElementById('main');
const POSITIONS = ['p1', 'p2', 'p3'];
const variant = getVariant();

const driverName = (id) => getDriver(id)?.name ?? '—';
const pointsLabel = (n) => (n === 1 ? '1 bod' : n >= 2 && n <= 4 ? `${n} body` : `${n} bodů`);

const CHECK = '<svg class="check" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="3" fill="none"/></svg>';

// ---------- Závody: varianta A (karty) ----------
function raceCards(selectedId, tips) {
  return `<ul class="race-cards" role="list">${RACES.map((race) => {
    const selected = race.id === selectedId;
    const tipped = tips[race.id] ? ' · tip uložen' : '';
    return `<li class="race-card${selected ? ' is-selected' : ''}">
      <p class="race-card__round">Kolo ${formatRound(race.round)}</p>
      <h3 class="race-card__name">${race.short}</h3>
      <p class="race-card__status">Stav: ${raceStatus(race.id)}${tipped}</p>
      ${selected
        ? `<a class="btn btn--primary" href="#/tip/${race.id}" aria-current="true">${CHECK} Vybráno<span class="visually-hidden">: ${race.short}</span></a>`
        : `<a class="btn btn--outline" href="#/tip/${race.id}">Vybrat závod<span class="visually-hidden">: ${race.short}</span></a>`}
    </li>`;
  }).join('')}</ul>`;
}

// ---------- Závody: varianta B (tabulka) ----------
function raceTable(selectedId, tips) {
  const rows = RACES.map((race) => {
    const selected = race.id === selectedId;
    const tipped = tips[race.id] ? ' · tip uložen' : '';
    return `<tr${selected ? ' class="is-selected"' : ''}>
      <th scope="row">${race.short}<span class="race-table__meta">Kolo ${formatRound(race.round)} · ${raceStatus(race.id)}${tipped}</span></th>
      <td class="col-wide">${formatRound(race.round)}</td>
      <td class="col-wide">${raceStatus(race.id)}${tipped}</td>
      <td>${selected
        ? `<a class="btn btn--primary btn--small" href="#/tip/${race.id}" aria-current="true">${CHECK} Vybráno<span class="visually-hidden">: ${race.short}</span></a>`
        : `<a class="link" href="#/tip/${race.id}">Vybrat<span class="visually-hidden">: ${race.short}</span></a>`}</td>
    </tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="data-table race-table">
    <caption class="visually-hidden">Závody sezóny</caption>
    <thead><tr><th scope="col">Závod</th><th scope="col" class="col-wide">Kolo</th><th scope="col" class="col-wide">Stav</th><th scope="col">Výběr</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

// ---------- Formulář tipu ----------
function tipForm(race, running = false) {
  const tip = getTip(race.id) ?? {};
  const options = (selected) =>
    `<option value="">Vyber jezdce</option>` +
    DRIVERS.map((d) => `<option value="${d.id}"${d.id === selected ? ' selected' : ''}>${d.name}</option>`).join('');

  const fields = POSITIONS.map((pos, i) => `
    <div class="field">
      <label for="${pos}">${i + 1}. místo <span aria-hidden="true">*</span></label>
      <select id="${pos}" name="${pos}" required aria-describedby="${pos}-error">${options(tip[pos])}</select>
      <p class="field-error" id="${pos}-error"></p>
    </div>`).join('');

  return `
    <section class="tip-panel" aria-labelledby="tip-title">
      <h2 id="tip-title" tabindex="-1">Tvůj tip — ${race.short}</h2>
      <p class="hint">Každého jezdce vyber právě jednou. Pole s * jsou povinná.</p>
      ${running ? taskReminder() : ''}
      <form id="tip-form" class="tip-form" novalidate>
        ${fields}
        <div class="field field--submit">
          <button class="btn btn--primary btn--block" type="submit">${tip.p1 ? 'Uložit změny' : 'Uložit tip'}</button>
        </div>
      </form>
      <div id="form-message" class="form-message" role="status" aria-live="polite"></div>
      <div id="tip-feedback"></div>
    </section>`;
}

// ---------- Zadání A/B úkolu ----------
const taskRace = () => getRace(TASK.raceId).short;
const taskReminder = () => `<p class="task-reminder"><strong>Úkol:</strong> ${taskRace()} ·
  ${TASK.drivers.map((id, i) => `${i + 1}. ${driverName(id)}`).join(' · ')}</p>`;

function renderTaskIntro() {
  return {
    title: 'F1 Predictor – tipování závodů Formule 1',
    html: `
      <h1 tabindex="-1">Tipni si pódium příští Grand Prix.</h1>
      <p class="lead">Vyber závod, zvol první tři jezdce a zjisti, kolik bodů získáš.</p>
      <section class="task-box" aria-labelledby="task-title">
        <h2 id="task-title">Tvůj úkol</h2>
        <p>Najdi v seznamu závodů <strong>${taskRace()}</strong> a tipni si na pódium:</p>
        <ol class="task-drivers">
          ${TASK.drivers.map((id, i) => `<li><span>${i + 1}. místo</span> <strong>${driverName(id)}</strong></li>`).join('')}
        </ol>
        <p>Pak tip ulož a ohodnoť, jak to šlo.
          Čas se měří až od kliknutí na „Začít úkol“, zadání si klidně přečti.</p>
        <button class="btn btn--primary" type="button" id="start-task">Začít úkol</button>
      </section>`,
    afterRender: () => document.getElementById('start-task').addEventListener('click', () => {
      startTimer();
      render();
    }),
  };
}

function renderRaces(selectedId = null) {
  const state = testState();
  if (state === 'new') return renderTaskIntro();
  const running = state === 'running';
  if (running && selectedId) registerRaceVisit(selectedId);
  const tips = getTips();
  const race = selectedId ? getRace(selectedId) : null;

  if (selectedId && !race) {
    return {
      title: 'Závod nenalezen – F1 Predictor',
      html: `<h1 tabindex="-1">Závod nebyl nalezen</h1>
             <p class="lead">Odkaz je neplatný nebo závod v ukázkových datech neexistuje.</p>
             <a class="btn btn--primary" href="#/zavody">Vybrat závod</a>`,
    };
  }

  return {
    title: race ? `Tip: ${race.short} – F1 Predictor` : 'F1 Predictor – tipování závodů Formule 1',
    focus: race ? '#tip-title' : 'h1',
    html: `
      <h1 tabindex="-1">Tipni si pódium příští Grand Prix.</h1>
      <p class="lead">Vyber závod, zvol první tři jezdce a zjisti, kolik bodů získáš.</p>
      ${running ? taskReminder() : ''}
      <h2 class="section-title">Vyber závod</h2>
      ${variant === 'A' ? raceCards(selectedId, tips) : raceTable(selectedId, tips)}
      ${race ? tipForm(race, running) : ''}`,
    afterRender: race ? () => bindTipForm(race) : null,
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

    POSITIONS.forEach((p) => {
      form.elements[p].removeAttribute('aria-invalid');
      document.getElementById(`${p}-error`).textContent = '';
    });
    message.className = 'form-message';
    message.textContent = '';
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
      feedback.innerHTML = `<p class="note">Závod už je vyhodnocený: za tento tip máš <strong>${pointsLabel(total)}</strong> z ${MAX_POINTS}.</p>`;
    }

    const ab = finishTimer(race.id);
    if (ab) showSurvey(feedback, ab);
  });
}

// ---------- Krátký dotazník po dokončení A/B úkolu ----------
function showSurvey(container, ab) {
  const scale = [1, 2, 3, 4, 5].map((n) => `
    <label class="choice"><input type="radio" name="ease" value="${n}"> ${n}${n === 1 ? ' – velmi obtížné' : n === 5 ? ' – velmi jednoduché' : ''}</label>`).join('');

  container.insertAdjacentHTML('beforeend', `
    <section class="ab-box" aria-labelledby="ab-title">
      <h3 id="ab-title">Úkol je splněný – ještě krátké hodnocení</h3>
      <dl>
        <dt>Varianta</dt><dd>${ab.variant}</dd>
        <dt>Čas</dt><dd>${ab.seconds.toLocaleString('cs-CZ')} s</dd>
        <dt>Pokusy o odeslání</dt><dd>${ab.attempts}</dd>
      </dl>
      <form id="ab-survey" class="survey" novalidate>
        <fieldset aria-describedby="ease-error">
          <legend>Jak jednoduché bylo splnit úkol? *</legend>
          <div class="scale">${scale}</div>
          <p class="field-error" id="ease-error"></p>
        </fieldset>
        <div class="field">
          <label for="note">Co bylo srozumitelné a co ti překáželo? (nepovinné)</label>
          <textarea id="note" name="note" rows="3"></textarea>
        </div>
        <button class="btn btn--primary" type="submit">Odeslat hodnocení</button>
      </form>
      <p id="survey-status" class="form-message" role="status" aria-live="polite"></p>
    </section>`);

  const form = document.getElementById('ab-survey');
  const status = document.getElementById('survey-status');

  form.addEventListener('change', (e) => {
    if (e.target.type === 'radio') document.getElementById(`${e.target.name}-error`).textContent = '';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ease = form.elements.ease.value;
    document.getElementById('ease-error').textContent = ease ? '' : 'Vyber hodnocení 1–5.';
    if (!ease) {
      form.querySelector('input[name="ease"]').focus();
      return;
    }

    form.querySelector('button').disabled = true;
    const ok = await submitResult(ab, { ease, note: form.elements.note.value.trim() });
    form.remove();
    status.className = `form-message form-message--${ok ? 'ok' : 'error'}`;
    status.textContent = ok
      ? 'Děkujeme! Výsledek je zaznamenaný.'
      : 'Výsledek se nepodařilo odeslat. Zkontroluj připojení k internetu a dej vědět organizátorovi.';
  });
}

// ---------- Moje tipy ----------
function renderMyTips() {
  const tips = getTips();
  const races = RACES.filter((r) => tips[r.id]).sort((a, b) => b.round - a.round);
  const head = `<h1 tabindex="-1">Moje tipy</h1>
    <p class="lead">Uložené tipy a body za vyhodnocené závody.</p>`;

  if (!races.length) {
    return {
      title: 'Moje tipy – F1 Predictor',
      html: `${head}
        <div class="empty"><p>Zatím nemáš žádný tip. Vyber závod a začni.</p>
        <a class="btn btn--outline" href="#/zavody">Vybrat závod</a></div>`,
    };
  }

  let sum = 0;
  const items = races.map((race) => {
    const tip = tips[race.id];
    const result = getResult(race.id);
    const points = result ? scoreTip(tip, result).total : null;
    if (points !== null) sum += points;
    return { race, tip, points };
  });

  const pointsHtml = (p) => (p === null ? '<span class="muted">čeká na výsledky</span>' : `<strong>${pointsLabel(p)}</strong>`);
  const editLink = ({ race, points }, cls) => (points === null
    ? `<a class="btn btn--outline ${cls}" href="#/tip/${race.id}">Upravit tip<span class="visually-hidden">: ${race.short}</span></a>`
    : '');

  const tableRows = items.map((it) => `<tr>
    <th scope="row">${it.race.short}</th>
    <td>${formatRound(it.race.round)}</td>
    ${POSITIONS.map((p) => `<td>${driverName(it.tip[p])}</td>`).join('')}
    <td>${pointsHtml(it.points)}</td>
    <td>${editLink(it, 'btn--small')}</td>
  </tr>`).join('');

  const cards = items.map((it) => `<li class="tip-card">
    <h2 class="tip-card__name">${it.race.short}</h2>
    <p class="tip-card__round">Kolo ${formatRound(it.race.round)}</p>
    <dl class="tip-card__picks">
      ${POSITIONS.map((p, i) => `<dt>${i + 1}. místo</dt><dd>${driverName(it.tip[p])}</dd>`).join('')}
    </dl>
    <p>Body: ${pointsHtml(it.points)}</p>
    ${editLink(it, 'btn--block')}
  </li>`).join('');

  return {
    title: 'Moje tipy – F1 Predictor',
    html: `${head}
      <p class="total-box">Celkem: <strong>${pointsLabel(sum)}</strong></p>
      <div class="table-wrap only-desktop"><table class="data-table">
        <caption class="visually-hidden">Přehled uložených tipů</caption>
        <thead><tr><th scope="col">Závod</th><th scope="col">Kolo</th><th scope="col">1. místo</th><th scope="col">2. místo</th><th scope="col">3. místo</th><th scope="col">Body</th><th scope="col">Akce</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table></div>
      <ul class="tip-cards only-mobile" role="list">${cards}</ul>`,
  };
}

// ---------- Pravidla ----------
function renderRules() {
  return {
    title: 'Pravidla – F1 Predictor',
    html: `
      <h1 tabindex="-1">Pravidla</h1>
      <p class="lead">U každého závodu tipuješ první tři místa. Každý tipovaný jezdec se hodnotí právě jednou.</p>
      <div class="rules-grid">
        <section class="box" aria-labelledby="r-scoring">
          <h2 id="r-scoring">Bodování</h2>
          <table class="data-table">
            <thead><tr><th scope="col">Situace</th><th scope="col">Body</th></tr></thead>
            <tbody>
              <tr><td>Jezdec je na přesně tipovaném místě</td><td><strong>${pointsLabel(POINTS.exact)}</strong></td></tr>
              <tr><td>Jezdec je v TOP 3, ale na jiném místě</td><td><strong>${pointsLabel(POINTS.inTop3)}</strong></td></tr>
              <tr><td>Jezdec není v TOP 3</td><td><strong>${pointsLabel(POINTS.miss)}</strong></td></tr>
            </tbody>
          </table>
          <p>Maximum za závod: <strong>${pointsLabel(MAX_POINTS)}</strong></p>
        </section>
        <div class="rules-side">
          <section class="box" aria-labelledby="r-how">
            <h2 id="r-how">Jak aplikace funguje</h2>
            <ol class="steps">
              <li>Vyber závod</li>
              <li>Zvol tři různé jezdce</li>
              <li>Ulož tip a sleduj body</li>
            </ol>
          </section>
          <section class="box" aria-labelledby="r-data">
            <h2 id="r-data">Ukládání dat</h2>
            <p>Tipy se ukládají jen v tomto prohlížeči. Po vymazání dat prohlížeče zmizí. Body se zobrazí, jakmile má závod výsledky.</p>
          </section>
        </div>
      </div>
      <a class="btn btn--primary" href="#/zavody">Vybrat závod</a>`,
  };
}

// ---------- Router ----------
function resolve() {
  const [, page = 'zavody', param] = location.hash.replace(/^#/, '').split('/');
  switch (page) {
    case 'zavody': return { route: 'zavody', view: renderRaces() };
    case 'tip': return { route: 'zavody', view: renderRaces(param) };
    case 'moje-tipy': return { route: 'moje-tipy', view: renderMyTips() };
    case 'pravidla': return { route: 'pravidla', view: renderRules() };
    default: return { route: null, view: {
      title: 'Stránka nenalezena – F1 Predictor',
      html: `<h1 tabindex="-1">Stránka nenalezena</h1><a class="btn btn--primary" href="#/zavody">Vybrat závod</a>`,
    } };
  }
}

let firstRender = true;

function render() {
  flushPending(); // dotazník zmizel (navigace / nové načtení) → odeslat aspoň měření
  const { route, view } = resolve();
  main.innerHTML = view.html;
  document.title = view.title;
  view.afterRender?.();

  document.querySelectorAll('.main-nav a').forEach((a) => {
    if (a.dataset.route === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  closeMenu();

  const target = main.querySelector(view.focus ?? 'h1');
  if (view.focus === '#tip-title' && target) {
    // Formulář je pod seznamem závodů – posunout k němu a předat fokus
    target.scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
  } else {
    if (!firstRender) target?.focus();
    window.scrollTo(0, 0);
  }
  firstRender = false;
}

// ---------- Mobilní menu ----------
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('main-nav');
const backdrop = document.querySelector('.menu-backdrop');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('.visually-hidden').textContent = open ? 'Zavřít menu' : 'Menu';
  nav.classList.toggle('is-open', open);
  backdrop.hidden = !open;
}
const closeMenu = () => setMenu(false);

toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
backdrop.addEventListener('click', closeMenu);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); toggle.focus(); }
});

// Odkazy „Přeskočit na obsah“ a „Zpět nahoru“ nesmí měnit hash (používá ho router)
document.querySelectorAll('a[href="#main"]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  window.scrollTo(0, 0);
  main.focus();
}));

// ---------- Start ----------
if (isDebug()) {
  const info = document.getElementById('debug-info');
  info.hidden = false;
  info.textContent = `Varianta A/B: ${variant}`;
}

if (!location.hash) history.replaceState(null, '', `${location.search}#/zavody`);
window.addEventListener('hashchange', render);
render();
