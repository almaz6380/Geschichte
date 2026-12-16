import { loadData } from './data.js';
import { addRoute, startRouter, rerender, navigate } from './router.js';
import { applyTheme, cycleTheme, themeLabel } from './theme.js';
import { handleBookmarkClick, showToast, esc } from './ui.js';
import { READY_LANGS, DEFAULT_LANG, t, setLang, getLang, detectLang } from './i18n.js';
import { getLangPref, setLangPref } from './store.js';
import { initAds, onRoute as adsOnRoute, onRoundFinished } from './ads.js';
import * as home from './views/home.js';
import * as epochs from './views/epochs.js';
import * as epoch from './views/epoch.js';
import * as event from './views/event.js';
import * as person from './views/person.js';
import * as timeline from './views/timeline.js';
import * as quiz from './views/quiz.js';
import * as search from './views/search.js';
import * as bookmarks from './views/bookmarks.js';
import * as themes from './views/themes.js';
import * as glossary from './views/glossary.js';
import * as regions from './views/regions.js';
import * as more from './views/more.js';
import * as notfound from './views/notfound.js';
import * as duel from './views/duel.js';
import * as hotseat from './views/hotseat.js';
import * as games from './views/games.js';
import * as daily from './views/daily.js';
import * as cards from './views/cards.js';
import * as achievements from './views/achievements.js';

// Neue Erfolge nach jeder beendeten Runde melden.
onRoundFinished(achievements.checkAchievements);
import { AUF_WELLAPPS } from './version.js';



export const IS_NATIVE = !!(window.Capacitor?.isNativePlatform?.() || document.documentElement.dataset.native === '1');
window.wgIsNative = IS_NATIVE;
if (IS_NATIVE) document.documentElement.classList.add('native');

const view = document.getElementById('view');
let cleanup = null;
let firstRender = true;

addRoute('/', home.render);
addRoute('/epochen', epochs.render);
addRoute('/epoche/:slug', epoch.render);
addRoute('/ereignis/:id', event.render);
addRoute('/person/:id', person.render);
addRoute('/zeitleiste', timeline.render);
addRoute('/quiz', quiz.render);
addRoute('/quiz/:slug', quiz.render);
addRoute('/suche', search.render);
addRoute('/lesezeichen', bookmarks.render);
addRoute('/themen', themes.renderList);
addRoute('/thema/:id', themes.renderDetail);
addRoute('/glossar', glossary.render);
addRoute('/glossar/:id', glossary.render);
addRoute('/regionen', regions.renderList);
addRoute('/region/:id', regions.renderDetail);
addRoute('/mehr', more.render);
// Auf WELLapps kein Duell per Link: Die Route führt zum Duell an einem Gerät.
addRoute('/duell', AUF_WELLAPPS ? hotseat.render : duel.render);
addRoute('/duell/lokal', hotseat.render);
addRoute('/spiel/zeitleiste', games.renderSort);
addRoute('/spiel/jahr', games.renderYear);
addRoute('/wer-bin-ich', games.renderWho);
addRoute('/spiel/wahr-falsch', games.renderTrueFalse);
addRoute('/erfolge', achievements.render);
addRoute('/taeglich', daily.render);
addRoute('/karten', cards.render);

const NAV_KEY = {
  '': 'home', epochen: 'epochen', epoche: 'epochen', ereignis: 'epochen', person: 'epochen',
  zeitleiste: 'zeitleiste', quiz: 'quiz', suche: 'suche', lesezeichen: 'lesezeichen',
  themen: 'themen', thema: 'themen', glossar: 'glossar', regionen: 'mehr', region: 'mehr', mehr: 'mehr',
  duell: 'quiz', spiel: 'quiz', erfolge: 'home', 'wer-bin-ich': 'quiz', taeglich: 'quiz', karten: 'quiz',
};
// Auf dem Handy liegen Themen/Glossar/Suche/Lesezeichen unter "Mehr".
const MOBILE_MORE = new Set(['themen', 'glossar', 'suche', 'lesezeichen', 'mehr']);

function markNav(path) {
  const key = NAV_KEY[path[0] || ''] || '';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const inBottom = a.closest('.bottom-nav');
    const active = a.dataset.nav === key || (inBottom && a.dataset.nav === 'mehr' && MOBILE_MORE.has(key));
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function onNavigate(match, ctx) {
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  markNav(ctx.path);
  adsOnRoute(ctx.path);
  if (!ctx.rerender) window.scrollTo(0, 0);
  try {
    cleanup = match ? match.handler(view, match.params, ctx) : notfound.render(view, {}, ctx);
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="empty card"><h2>${esc(t('app.error'))}</h2><p>${esc(err.message)}</p></div>`;
  }
  // Nach einem Seitenwechsel den Fokus auf die neue Überschrift setzen, damit Tastatur-
  // und Screenreader-Nutzer nicht auf einem verschwundenen Link stehen bleiben.
  if (!firstRender && !ctx.rerender && !view.contains(document.activeElement)) focusView();
  firstRender = false;
}

function focusView() {
  const h1 = view.querySelector('h1');
  const target = h1 || view;
  if (h1 && !h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

function setupSkipLink() {
  // "#view" würde als Route gelesen; stattdessen direkt fokussieren.
  document.querySelector('.skip-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    focusView();
  });
}

function setupTheme() {
  applyTheme();
  document.getElementById('theme-btn')?.addEventListener('click', () => {
    const next = cycleTheme();
    showToast(t('theme.toast', { name: themeLabel(next) }));
  });
}

function setupInstall() {
  const btn = document.getElementById('install-btn');
  let deferred = null;
  if (IS_NATIVE) { window.wgInstall = { available: () => false, prompt: async () => {} }; return; }
  window.wgInstall = {
    available: () => !!deferred,
    prompt: async () => {
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      btn.hidden = true;
    },
  };
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
    document.dispatchEvent(new CustomEvent('wg:installable'));
  });
  btn?.addEventListener('click', () => window.wgInstall.prompt());
  window.addEventListener('appinstalled', () => { btn.hidden = true; deferred = null; showToast(t('app.installed')); });
}

function setupServiceWorker() {
  if (IS_NATIVE) return;
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            showToast(t('app.update.available'), { action: t('app.update.action'), onAction: () => location.reload(), sticky: true });
          }
        });
      });
    } catch (err) {
      console.warn('Service Worker konnte nicht registriert werden:', err);
    }
  });
}

// Statische Texte in index.html übersetzen.
function applyStaticTexts() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.setAttribute('title', t(el.dataset.i18nTitle)); });
  document.querySelectorAll('[data-i18n-content]').forEach((el) => { el.setAttribute('content', t(el.dataset.i18nContent)); });
  document.title = t('app.name');
}

// Lädt die Inhalte der aktuellen Sprache. Fehlt eine Übersetzung noch, greift Deutsch.
async function loadLanguageData() {
  try {
    await loadData(`./data/${getLang()}/`);
  } catch (err) {
    if (getLang() === DEFAULT_LANG) throw err;
    console.warn(`Inhalte für "${getLang()}" nicht verfügbar, es wird Deutsch geladen.`, err);
    setLang(DEFAULT_LANG);
    await loadData(`./data/${DEFAULT_LANG}/`);
  }
}

function setupLangPicker() {
  const sel = document.getElementById('lang-select');
  if (!sel) return;
  sel.innerHTML = READY_LANGS.map((l) => `<option value="${l.code}">${esc(l.name)}</option>`).join('');
  sel.value = getLang();
  sel.addEventListener('change', async () => {
    const code = sel.value;
    setLangPref(code);
    setLang(code);
    sel.value = getLang();
    try {
      await loadLanguageData();
    } catch (err) {
      console.error(err);
      showToast(t('app.loadFailed'));
      return;
    }
    sel.value = getLang();
    applyStaticTexts();
    applyTheme();
    rerender();
  });
}

async function main() {
  const pref = getLangPref();
  setLang(READY_LANGS.some((l) => l.code === pref) ? pref : detectLang());
  applyStaticTexts();
  setupTheme();
  setupInstall();
  setupServiceWorker();
  setupLangPicker();
  setupSkipLink();
  document.addEventListener('click', (e) => {
    if (handleBookmarkClick(e)) return;
    // Ein Link auf die gerade offene Route (z. B. „zurück“ mitten in einer Spielrunde)
    // löst kein hashchange aus; dann die Seite neu aufbauen.
    const a = e.target.closest?.('a[href^="#/"]');
    if (a && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && a.getAttribute('href') === location.hash) {
      e.preventDefault();
      navigate(location.hash);
    }
  });
  try {
    await loadLanguageData();
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="empty card"><h2>${esc(t('app.loadFailed'))}</h2><p>${esc(err.message)}</p><button class="btn btn-primary" onclick="location.reload()">${esc(t('app.retry'))}</button></div>`;
    return;
  }
  startRouter(onNavigate);
  initAds();
}

main();
