// Rang und Erfolge (seit 1.6). Die Werte kommen aus js/progress.js, hier wird nur gezeichnet.
import { DB } from '../data.js';
import { esc, setTitle, backLink, progressBar, showToast } from '../ui.js';
import {
  getQuizProgress, getDaily, getGameBest, getAllCards, getDuels, getBookmarks,
  getSeenAchievements, setSeenAchievements,
} from '../store.js';
import { ACHIEVEMENTS, RANKS, collectStats, rankFor, unlocked, newlyUnlocked } from '../progress.js';
import { t } from '../i18n.js';

export function currentStats() {
  return collectStats({
    epochIds: DB.epochs.map((e) => e.id),
    progress: getQuizProgress(),
    daily: getDaily(),
    games: getGameBest(),
    cards: getAllCards(),
    duels: getDuels(),
    bookmarks: getBookmarks(),
  });
}

// Nach jedem Rundenende aufgerufen: neue Erfolge kurz melden (einer nach dem anderen).
export function checkAchievements() {
  const { fresh, seen } = newlyUnlocked(currentStats(), getSeenAchievements());
  setSeenAchievements(seen);
  fresh.forEach((id, i) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    setTimeout(() => showToast(t('ach.unlocked', { name: `${a.icon} ${t(`ach.${id}.title`)}` })), 900 + i * 2800);
  });
}

// Kleine Karte mit Rang und Sternen (Startseite, Quiz-Übersicht).
export function rankCard() {
  const s = currentStats();
  const { rank, next, toNext, index } = rankFor(s.stars);
  const max = DB.epochs.length * 3;
  return `<a class="card card-link rank-card" href="#/erfolge">
    <span class="rank-badge" aria-hidden="true">${index + 1}</span>
    <span class="rank-text">
      <span class="muted">${esc(t('rank.label'))}</span>
      <span class="title">${esc(t(`rank.${rank.key}`))}</span>
      <span class="sub">★ ${s.stars} / ${max}${next ? ` · ${esc(t('rank.toNext', { n: toNext, rank: t(`rank.${next.key}`) }))}` : ''}</span>
      ${progressBar(next ? ((s.stars - rank.min) / (next.min - rank.min)) * 100 : 100, t('rank.label'))}
    </span>
    <span class="rank-ach">🏅 ${unlocked(s).length}/${ACHIEVEMENTS.length}</span>
  </a>`;
}

export function render(el) {
  setTitle(t('ach.title'));
  const s = currentStats();
  const { index } = rankFor(s.stars);
  const got = new Set(unlocked(s));
  el.innerHTML = `${backLink('#/', t('nav.home'))}
    <h1>${esc(t('ach.title'))}</h1>
    <p class="muted">${esc(t('ach.intro'))}</p>
    ${rankCard()}
    <section class="section">
      <h2 class="section-title">${esc(t('rank.all'))}</h2>
      <ol class="card rank-list">
        ${RANKS.map((r, i) => `<li class="${i <= index ? 'done' : ''}${i === index ? ' current' : ''}">
          <span class="title">${esc(t(`rank.${r.key}`))}</span><span class="muted">★ ${r.min}</span></li>`).join('')}
      </ol>
    </section>
    <section class="section">
      <h2 class="section-title">${esc(t('ach.list', { n: got.size, total: ACHIEVEMENTS.length }))}</h2>
      <ul class="ach-grid">
        ${ACHIEVEMENTS.map((a) => `<li class="card ach${got.has(a.id) ? ' done' : ''}">
          <span class="ach-icon" aria-hidden="true">${got.has(a.id) ? a.icon : '🔒'}</span>
          <span><span class="title">${esc(t(`ach.${a.id}.title`))}</span><span class="sub">${esc(t(`ach.${a.id}.text`))}</span></span>
        </li>`).join('')}
      </ul>
    </section>`;
}
