import { DB } from './data.js';
import { isBookmarked, toggleBookmark, getQuizProgress } from './store.js';
import { starsFor } from './progress.js';
import { epochImage } from './images.js';
import { t, plural, getLocale } from './i18n.js';

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

let nfCache = { locale: null, nf: null };
function num(n) {
  const locale = getLocale();
  if (nfCache.locale !== locale) nfCache = { locale, nf: new Intl.NumberFormat(locale) };
  return nfCache.nf.format(n);
}

// Ab 10 000 mit Tausendertrennzeichen ("12.000 v. Chr."), darunter ohne ("2055 v. Chr.").
function yearNum(abs) { return abs >= 10000 ? num(abs) : String(abs); }

// Ein Jahr 0 gibt es nicht; falls es in Daten auftaucht, als 1 v. Chr. behandeln.
const fixYear = (y) => (y === 0 ? -1 : y);

export function formatYear(year, approx = false) {
  if (year === null || year === undefined) return t('year.unknown');
  year = fixYear(year);
  const n = yearNum(Math.abs(year));
  const s = year < 0 ? t('year.bc', { n }) : (year < 1000 ? t('year.ad', { n }) : n);
  return approx ? t('year.approx', { s }) : s;
}

export function formatRange(start, end, approx = false) {
  if (end === null || end === undefined || end === start) return formatYear(start, approx);
  start = fixYear(start); end = fixYear(end);
  let s;
  if (start < 0 && end < 0) s = t('year.bc', { n: `${yearNum(-start)}–${yearNum(-end)}` });
  else if (start > 0 && end >= 1000 && start >= 1000) s = `${start}–${end}`;
  // Beide n. Chr., aber mindestens eines unter 1000: Zusatz nur einmal ("800–1200 n. Chr.").
  else if (start > 0 && end > 0) s = t('year.ad', { n: `${start}–${end}` });
  else return `${formatYear(start, approx)} – ${formatYear(end)}`;
  return approx ? t('year.approx', { s }) : s;
}

export function epochRange(e) {
  const end = e.end >= 2026 ? t('year.today') : formatYear(e.end);
  return `${formatYear(e.start, e.start <= -10000)} – ${end}`;
}

export function lifeSpan(p) {
  if (p.born === null && p.died === null) return '';
  const b = p.born === null ? t('year.unknown') : formatYear(p.born);
  const d = p.died === null ? '' : formatYear(p.died);
  const span = `${b}${d ? ' – ' + d : ''}`;
  return p.approx ? t('year.approx', { s: span }) : span;
}

export { plural };

// link: false für Stellen, die selbst schon ein Link sind (verschachtelte Links sind in HTML unzulässig).
export function regionChip(regionId, { link = true } = {}) {
  const r = DB.regionsById.get(regionId);
  if (!r) return '';
  const inner = `<span class="dot"></span>${esc(r.name)}`;
  return link
    ? `<a class="chip" href="#/region/${r.id}" style="--chip-color:${r.color}">${inner}</a>`
    : `<span class="chip" style="--chip-color:${r.color}">${inner}</span>`;
}

export function epochChip(epochId) {
  const e = DB.epochsById.get(epochId);
  if (!e) return '';
  return `<a class="chip" href="#/epoche/${e.id}" style="--chip-color:${e.color}"><span class="dot"></span>${esc(e.title)}</a>`;
}

export function themeChip(th) {
  return `<a class="chip" href="#/thema/${th.id}" style="--chip-color:${th.color}"><span class="dot"></span>${esc(th.title)}</a>`;
}

export function tagChips(tags) {
  return `<div class="chip-row">${(tags || []).map((tag) => `<a class="chip chip-tag" href="#/suche?q=${encodeURIComponent(tag)}">#${esc(tag)}</a>`).join('')}</div>`;
}

export function epochTile(e, index) {
  const n = DB.eventsByEpoch.get(e.id)?.length ?? 0;
  const p = DB.personsByEpoch.get(e.id)?.length ?? 0;
  return `
    <a class="card card-link epoch-tile${epochImage(e.id) ? ' has-img' : ''}" href="#/epoche/${e.id}" style="--epoch-color:${e.color}">
      ${epochImage(e.id) ? `<span class="epoch-img" style="background-image:url('${epochImage(e.id)}')" aria-hidden="true"></span>` : ''}
      <span class="epoch-num" aria-hidden="true">${index ?? e.order}</span>
      <div class="epoch-range">${esc(epochRange(e))}</div>
      <h3>${esc(e.title)}</h3>
      <p class="muted">${esc(e.summary)}</p>
      <div class="tile-meta"><span>${plural(n, 'unit.event')}</span><span>${plural(p, 'unit.person')}</span>${starsSpan(starsFor(getQuizProgress()[e.id]))}</div>
    </a>`;
}

// ★★☆ – Sterne je Epoche aus dem Quiz (50 % / 80 % / alles richtig).
export function starsSpan(n) {
  return `<span class="stars" aria-label="${esc(t('stars.label', { n }))}">${'★'.repeat(n)}<span class="stars-off">${'★'.repeat(3 - n)}</span></span>`;
}

// Kleine Bildkarte für die Zeitreise auf der Startseite.
export function epochCard(e) {
  const img = epochImage(e.id);
  return `<a class="epoch-card${img ? ' has-img' : ''}" href="#/epoche/${e.id}" style="--epoch-color:${e.color}${img ? `;background-image:url('${img}')` : ''}">
    <span class="epoch-card-body"><span class="epoch-range">${esc(epochRange(e))}</span>
    <span class="title">${esc(e.title)}</span>${starsSpan(starsFor(getQuizProgress()[e.id]))}</span>
  </a>`;
}

export function themeTile(th) {
  const n = (th.eventIds || []).length;
  return `
    <a class="card card-link theme-tile" href="#/thema/${th.id}" style="--epoch-color:${th.color}">
      <div class="epoch-range">${esc(t('tile.theme.kicker'))}</div>
      <h3>${esc(th.title)}</h3>
      ${th.subtitle ? `<div class="muted">${esc(th.subtitle)}</div>` : ''}
      <p class="muted">${esc(th.summary)}</p>
      <div class="tile-meta"><span>${esc(t('tile.theme.events', { events: plural(n, 'unit.event') }))}</span></div>
    </a>`;
}

export function regionTile(r) {
  const n = DB.eventsByRegion.get(r.id)?.length ?? 0;
  const p = DB.personsByRegion.get(r.id)?.length ?? 0;
  return `
    <a class="card card-link region-tile" href="#/region/${r.id}" style="--epoch-color:${r.color}">
      <h3>${esc(r.name)}</h3>
      <div class="tile-meta"><span>${plural(n, 'unit.event')}</span><span>${plural(p, 'unit.person')}</span></div>
    </a>`;
}

export function eventItem(ev, { showEpoch = false } = {}) {
  const epoch = DB.epochsById.get(ev.epochId);
  return `
    <a class="list-item ${ev.importance === 3 ? 'milestone' : ''}" href="#/ereignis/${ev.id}" style="--epoch-color:${epoch?.color ?? 'var(--accent)'}">
      <span class="year">${esc(formatRange(ev.year, ev.endYear, ev.approx))}</span>
      <span>
        <span class="title">${esc(ev.title)}</span>${ev.importance === 3 ? ` <span class="star" title="${esc(t('ui.milestone'))}">★</span>` : ''}
        <div class="sub">${esc(ev.summary)}</div>
        ${showEpoch && epoch ? `<div class="sub sub-epoch"><span class="dot" style="background:${epoch.color}"></span>${esc(epoch.title)}</div>` : ''}
      </span>
    </a>`;
}

export function personItem(p) {
  const epoch = DB.epochsById.get(p.epochId);
  return `
    <a class="list-item" href="#/person/${p.id}" style="--epoch-color:${epoch?.color ?? 'var(--accent)'}">
      <span class="year">${esc(lifeSpan(p) || '–')}</span>
      <span>
        <span class="title">${esc(p.name)}</span>
        <div class="sub">${esc(p.role)}</div>
      </span>
    </a>`;
}

export function personCard(p) {
  const epoch = DB.epochsById.get(p.epochId);
  const initials = p.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return `
    <a class="card card-link person-card" href="#/person/${p.id}" style="--epoch-color:${epoch?.color ?? 'var(--accent)'}">
      <span class="avatar" aria-hidden="true">${esc(initials)}</span>
      <span>
        <span class="title">${esc(p.name)}</span>
        <div class="sub">${esc(p.role)}</div>
        <div class="sub muted">${esc(lifeSpan(p))}</div>
      </span>
    </a>`;
}

export function termItem(g, { showEpoch = true } = {}) {
  const epoch = g.epochId ? DB.epochsById.get(g.epochId) : null;
  const related = (g.related || []).map((id) => {
    const ev = DB.eventsById.get(id); if (ev) return `<a class="chip" href="#/ereignis/${ev.id}">${esc(ev.title)}</a>`;
    const p = DB.personsById.get(id); if (p) return `<a class="chip" href="#/person/${p.id}">${esc(p.name)}</a>`;
    const e = DB.epochsById.get(id); if (e) return `<a class="chip" href="#/epoche/${e.id}">${esc(e.title)}</a>`;
    return '';
  }).join('');
  return `
    <article class="term" id="term-${esc(g.id)}">
      <h3 class="term-title">${esc(g.term)}${showEpoch && epoch ? ` <a class="term-epoch" href="#/epoche/${epoch.id}" style="color:${epoch.color}">${esc(epoch.title)}</a>` : ''}</h3>
      <p>${esc(g.definition)}</p>
      ${related ? `<div class="chip-row">${related}</div>` : ''}
    </article>`;
}

export function bookmarkButton(type, id, label = null) {
  const text = label ?? t('ui.bookmark.save');
  const on = isBookmarked(type, id);
  return `<button type="button" class="bm-btn" data-bm-type="${type}" data-bm-id="${esc(id)}" aria-pressed="${on}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${on ? 'i-bookmark-filled' : 'i-bookmark'}"/></svg>
      <span>${esc(on ? t('ui.bookmark.saved') : text)}</span>
    </button>`;
}

export function handleBookmarkClick(e) {
  const btn = e.target.closest('[data-bm-type]');
  if (!btn) return false;
  const on = toggleBookmark(btn.dataset.bmType, btn.dataset.bmId);
  btn.setAttribute('aria-pressed', String(on));
  btn.querySelector('use').setAttribute('href', on ? '#i-bookmark-filled' : '#i-bookmark');
  btn.querySelector('span').textContent = on ? t('ui.bookmark.saved') : t('ui.bookmark.save');
  showToast(on ? t('toast.bookmark.added') : t('toast.bookmark.removed'));
  return true;
}

let toastTimer = null;
export function showToast(text, { action, onAction, sticky = false } = {}) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  t.hidden = false;
  if (action && onAction) t.querySelector('button').addEventListener('click', () => { t.hidden = true; onAction(); });
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(() => { t.hidden = true; }, 2500);
}

export function setTitle(title) {
  const app = t('app.name');
  document.title = title ? `${title} – ${app}` : app;
}

// Kurze Meldung für Screenreader (unsichtbare Live-Region in index.html).
export function announce(text) {
  const el = document.getElementById('sr-status');
  if (!el) return;
  el.textContent = '';
  // Neu setzen, damit auch dieselbe Meldung zweimal hintereinander vorgelesen wird.
  setTimeout(() => { el.textContent = text; }, 50);
}

// Fortschrittsbalken mit ARIA-Werten.
export function progressBar(percent, label) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"${label ? ` aria-label="${esc(label)}"` : ''}><span style="width:${p}%"></span></div>`;
}

export function backLink(href, label) {
  return `<a class="back-link" href="${href}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow-left"/></svg>${esc(label)}</a>`;
}

export function emptyState(title, text, linkHref, linkLabel) {
  return `<div class="empty card"><h2>${esc(title)}</h2><p>${esc(text)}</p>${linkHref ? `<a class="btn btn-primary" href="${linkHref}">${esc(linkLabel)}</a>` : ''}</div>`;
}

export function sectionHead(title, id, extra = '') {
  return `<div class="section-head" ${id ? `id="${esc(id)}"` : ''}><h2>${esc(title)}</h2>${extra}</div>`;
}

// Scrollt zu einem Anker innerhalb der aktuellen View (Hash bleibt Route).
// Der Container (#view) bleibt über Seitenwechsel bestehen, daher nur einmal binden.
export function bindAnchorScroll(container) {
  if (container.dataset.anchorBound) return;
  container.dataset.anchorBound = '1';
  container.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-anchor]');
    if (!a) return;
    e.preventDefault();
    const target = container.querySelector('#' + CSS.escape(a.dataset.anchor));
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 120;
    window.scrollTo({ top, behavior: 'smooth' });
    container.querySelectorAll('a[data-anchor]').forEach((x) => x.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'true');
  });
}
