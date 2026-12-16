import { DB } from '../data.js';
import { esc, setTitle } from '../ui.js';
import { getQuizProgress, getBookmarks, resetQuizProgress, resetAllData, getTheme, getAdFreeUntil, isAdFree, getShareDay, grantShareReward } from '../store.js';
import { cycleTheme, themeLabel, applyTheme } from '../theme.js';
import { showToast } from '../ui.js';
import { APP_VERSION } from '../version.js';
import { t, plural, getLang } from '../i18n.js';
import { hasPrivacyOptions, showPrivacyOptions, adFreeChanged } from '../ads.js';
import { share } from '../share.js';
import { today } from '../cards.js';
import { AUF_WELLAPPS } from '../version.js';
import { otherApps, storeUrl } from '../wellapps.js';

// ⚠ Adresse der Web-Fassung, auf die die native App fuer Datenschutz und
// Impressum verlinkt. Seit 28.09.2026 GitHub Pages statt Vercel: Vercel hatte
// den gesamten Account pausiert, weil eine andere App des Kontos ihr Kontingent
// gesprengt hatte — und damit lagen die Pflichtangaben tot, die Apple und
// Google verlangen. GitHub Pages ist fuer oeffentliche Repositories kostenlos
// und ohne Kontingent, das diese App sprengen koennte.
//
// ⚠ Wer das aendert, aendert auch: datenschutz.html und privacy.html (der
// Hoster ist dort Pflichtangabe, keine Kosmetik), docs/store-texte.md,
// docs/APP-STORES.md sowie die URLs in App Store Connect und Play Console.
const WEB_BASE = 'https://almaz6380.github.io/Geschichte/';

// Rechtliche Seiten je Sprache; in der nativen App liegen sie online und öffnen im Browser.
function legalLink(de, en, label) {
  const file = getLang() === 'de' ? de : en;
  const native = window.wgIsNative;
  return `<a class="btn btn-small" href="${native ? WEB_BASE + file : './' + file}"${native ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}</a>`;
}

// Eine Zeile je App; öffnet die Store-Seite außerhalb der App (wie die Rechtslinks: target="_blank").
function wellAppRow(app) {
  return `<li><a class="wellapp" href="${storeUrl(app)}" target="_blank" rel="noopener">
    <img src="./icons/apps/${app.id}.webp" alt="" width="48" height="48" loading="lazy">
    <span><span class="title">${esc(app.nameKey ? t(app.nameKey) : app.name)}</span><span class="sub">${esc(t(app.sub))}</span></span>
  </a></li>`;
}

// Nur Lesezeichen zählen, deren Inhalt es (noch) gibt – wie auf der Lesezeichen-Seite.
function bookmarkTotal() {
  const bm = getBookmarks();
  return bm.epoch.filter((id) => DB.epochsById.has(id)).length
    + bm.event.filter((id) => DB.eventsById.has(id)).length
    + bm.person.filter((id) => DB.personsById.has(id)).length;
}

// „App teilen“: nur in den Store-Apps (dort gibt es Werbung, die pausieren kann).
const SHARE_URL = 'https://almaz6380.github.io/Geschichte/get.html';
function shareSection() {
  if (!window.wgIsNative || AUF_WELLAPPS) return '';
  const done = getShareDay() === today();
  const status = isAdFree()
    ? t('share.app.active', { time: new Date(getAdFreeUntil()).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) })
    : (done ? t('share.app.tomorrow') : t('share.app.sub'));
  return `<section class="section">
      <h2 class="section-title">${esc(t('share.app.title'))}</h2>
      <div class="card"><div class="setting-row">
        <span><span class="title">${esc(t('share.app.headline'))}</span><span class="sub">${esc(status)}</span></span>
        <button type="button" class="btn btn-small btn-primary" id="more-share">${esc(t('share.app.action'))}</button>
      </div></div>
    </section>`;
}

export function render(el) {
  setTitle(t('nav.more'));
  const progress = getQuizProgress();
  const mastered = DB.epochs.filter((e) => progress[e.id] && progress[e.id].best / progress[e.id].total >= 0.8).length;

  el.innerHTML = `
    <h1>${esc(t('nav.more'))}</h1>
    <p class="muted">${esc(t('more.intro'))}</p>

    <section class="section">
      <h2 class="section-title">${esc(t('more.discover'))}</h2>
      <div class="card-grid">
        <a class="card card-link hub-card" href="#/themen"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-topic"/></svg><span><span class="title">${esc(t('home.section.themes'))}</span><span class="sub">${esc(t('more.themes.sub', { themes: plural(DB.themes.length, 'unit.theme') }))}</span></span></a>
        <a class="card card-link hub-card" href="#/glossar"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-glossary"/></svg><span><span class="title">${esc(t('glossary.title'))}</span><span class="sub">${esc(t('home.hub.glossary.sub', { terms: plural(DB.glossary.length, 'unit.term') }))}</span></span></a>
        <a class="card card-link hub-card" href="#/regionen"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-globe"/></svg><span><span class="title">${esc(t('regions.title'))}</span><span class="sub">${esc(t('more.regions.sub'))}</span></span></a>
        <a class="card card-link hub-card" href="#/suche"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-search"/></svg><span><span class="title">${esc(t('search.title'))}</span><span class="sub">${esc(t('more.search.sub'))}</span></span></a>
        <a class="card card-link hub-card" href="#/lesezeichen"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-bookmark"/></svg><span><span class="title">${esc(t('bookmarks.title'))}</span><span class="sub">${esc(t('more.bookmarks.sub', { entries: plural(bookmarkTotal(), 'unit.entry') }))}</span></span></a>
        <a class="card card-link hub-card" href="#/quiz"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-quiz"/></svg><span><span class="title">${esc(t('nav.quiz'))}</span><span class="sub">${esc(t('home.progress.title', { done: mastered, total: DB.epochs.length }))}</span></span></a>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">${esc(t('more.settings'))}</h2>
      <div class="card settings">
        <div class="setting-row">
          <span><span class="title">${esc(t('more.theme.title'))}</span><span class="sub" id="theme-label">${esc(themeLabel(getTheme()))}</span></span>
          <button type="button" class="btn btn-small" id="more-theme">${esc(t('more.theme.action'))}</button>
        </div>
        <div class="setting-row">
          <span><span class="title">${esc(t('more.progress.title'))}</span><span class="sub">${esc(t('more.progress.sub'))}</span></span>
          <button type="button" class="btn btn-small" id="more-reset">${esc(t('more.progress.action'))}</button>
        </div>
        <div class="setting-row">
          <span><span class="title">${esc(t('more.data.title'))}</span><span class="sub">${esc(t('more.data.sub'))}</span></span>
          <button type="button" class="btn btn-small" id="more-wipe">${esc(t('more.data.action'))}</button>
        </div>
        ${hasPrivacyOptions() ? `<div class="setting-row">
          <span><span class="title">${esc(t('more.ads.title'))}</span><span class="sub">${esc(t('more.ads.sub'))}</span></span>
          <button type="button" class="btn btn-small" id="more-ads">${esc(t('more.ads.action'))}</button>
        </div>` : ''}
        ${'caches' in window && !window.wgIsNative ? `<div class="setting-row">
          <span><span class="title">${esc(t('more.offline.title'))}</span><span class="sub">${esc(t('more.offline.sub'))}</span></span>
          <button type="button" class="btn btn-small" id="more-refresh">${esc(t('more.offline.action'))}</button>
        </div>` : ''}
      </div>
    </section>

    ${shareSection()}

    <section class="section">
      <h2 class="section-title">${esc(t('wellapps.title'))}</h2>
      <ul class="card wellapps">${otherApps().map(wellAppRow).join('')}</ul>
    </section>

    <section class="section">
      <h2 class="section-title">${esc(t('more.about.title'))}</h2>
      <div class="card about">
        <p><strong>${esc(t('app.name'))}</strong> ${esc(t('more.about.text'))}</p>
        <div class="stats-row">
          <div class="stat"><b>${DB.epochs.length}</b><span>${esc(t('unit.epoch.other'))}</span></div>
          <div class="stat"><b>${DB.themes.length}</b><span>${esc(t('unit.theme.other'))}</span></div>
          <div class="stat"><b>${DB.events.length}</b><span>${esc(t('unit.event.other'))}</span></div>
          <div class="stat"><b>${DB.persons.length}</b><span>${esc(t('unit.person.other'))}</span></div>
          <div class="stat"><b>${DB.glossary.length}</b><span>${esc(t('unit.term.other'))}</span></div>
          <div class="stat"><b>${DB.quiz.length}</b><span>${esc(t('home.stat.quiz'))}</span></div>
        </div>
        <p class="muted">${esc(t('more.about.note'))}</p>
        <p class="muted">${esc(t('more.version', { version: APP_VERSION, kind: window.wgIsNative ? t('more.kind.native') : t('more.kind.pwa') }))}</p>
        <p>
          ${legalLink('datenschutz.html', 'privacy.html', t('more.privacy'))}
          ${legalLink('impressum.html', 'imprint.html', t('more.imprint'))}
        </p>
      </div>
    </section>
  `;

  el.querySelector('#more-theme').addEventListener('click', () => {
    const scheme = cycleTheme();
    el.querySelector('#theme-label').textContent = themeLabel(scheme);
  });
  el.querySelector('#more-reset').addEventListener('click', () => {
    if (confirm(t('quiz.reset.confirm'))) { resetQuizProgress(); showToast(t('more.progress.done')); render(el); }
  });
  el.querySelector('#more-wipe').addEventListener('click', () => {
    if (!confirm(t('more.data.confirm'))) return;
    resetAllData();
    applyTheme();
    showToast(t('more.data.done'));
    render(el);
  });
  el.querySelector('#more-ads')?.addEventListener('click', () => showPrivacyOptions());
  el.querySelector('#more-share')?.addEventListener('click', async () => {
    const r = await share({ title: t('app.name'), text: t('share.app.text'), url: SHARE_URL });
    // Belohnt wird nur echtes Teilen bzw. Kopieren des Links, einmal am Tag.
    if (r === 'cancelled' || r === 'prompt') return;
    if (getShareDay() !== today()) {
      grantShareReward(today());
      adFreeChanged();
      showToast(t('share.app.thanks'));
    }
    render(el);
  });
  el.querySelector('#more-refresh')?.addEventListener('click', async () => {
    // Ohne Verbindung würde das Löschen der Caches die App bis zum nächsten Online-Gang unbrauchbar machen.
    const online = navigator.onLine && await fetch('./index.html', { cache: 'no-store' }).then((r) => r.ok, () => false);
    if (!online) { showToast(t('more.offline.noNetwork')); return; }
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
      await Promise.all(regs.map((r) => r.unregister()));
      showToast(t('more.offline.done'));
      setTimeout(() => location.reload(), 600);
    } catch {
      location.reload();
    }
  });
}
