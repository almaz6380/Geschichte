import { DB, randomEvent } from '../data.js';
import { esc, epochCard, formatRange, regionChip, epochChip, setTitle, sectionHead } from '../ui.js';
import { rankCard } from './achievements.js';
import { startImage } from '../images.js';
import { isInstallHintDismissed, dismissInstallHint, getDaily } from '../store.js';
import { dateKey, currentStreak, playedToday, EMPTY_DAILY } from '../daily.js';
import { t, plural } from '../i18n.js';
import { AUF_WELLAPPS } from '../version.js';

// Nur ein Listener für "App installierbar", egal wie oft die Startseite gezeichnet wird.
let onInstallable = null;

export function render(el, params, ctx) {
  setTitle('');
  const ev = randomEvent();
  const epoch = ev ? DB.epochsById.get(ev.epochId) : null;

  const daily = getDaily() || EMPTY_DAILY();
  const today = dateKey();
  const streak = currentStreak(daily, today);
  const doneToday = playedToday(daily, today);

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const showIosHint = !window.wgIsNative && !AUF_WELLAPPS && isIOS && !standalone && !isInstallHintDismissed();
  const showAndroidHint = !AUF_WELLAPPS && !standalone && !isInstallHintDismissed() && window.wgInstall?.available();

  const hero = startImage();
  el.innerHTML = `
    <section class="home-hero${hero ? ' has-img' : ''}"${hero ? ` style="background-image:url('${hero}')"` : ''}>
      <div class="home-hero-inner">
        <h1>${esc(t('app.name'))}</h1>
        <p>${esc(t('home.hero.sub'))}</p>
        <a class="btn btn-primary btn-big" href="#/epochen">${esc(t('home.hero.cta'))}</a>
        <div class="hero-links">
          <a href="#/quiz">${esc(t('home.cta.quiz'))}</a>
          <a href="#/zeitleiste">${esc(t('home.cta.timeline'))}</a>
          <a href="#/spiel/wahr-falsch">${esc(t('tf.title'))}</a>
        </div>
      </div>
    </section>

    ${rankCard()}

    ${showIosHint ? `
    <section class="card install-hint" id="ios-hint">
      <h3>${esc(t('home.install.title'))}</h3>
      <p class="muted">${esc(t('home.install.ios'))}</p>
      <button type="button" class="btn btn-small" id="ios-hint-close">${esc(t('home.install.dismiss'))}</button>
    </section>` : ''}
    ${showAndroidHint ? `
    <section class="card install-hint" id="ios-hint">
      <h3>${esc(t('home.install.title'))}</h3>
      <p class="muted">${esc(t('home.install.android', { name: t('app.name') }))}</p>
      <div class="btn-row" style="margin-bottom:0"><button type="button" class="btn btn-primary btn-small" id="install-now">${esc(t('home.install.action'))}</button><button type="button" class="btn btn-small" id="ios-hint-close">${esc(t('home.install.dismiss'))}</button></div>
    </section>` : ''}

    <section class="card daily-home">
      <div class="muted">${esc(t('home.daily.kicker'))}${streak ? ` · 🔥 ${esc(t('home.daily.streak', { days: plural(streak, 'unit.day') }))}` : ''}</div>
      <h3>${esc(doneToday ? t('home.daily.done') : t('home.daily.title'))}</h3>
      <div class="btn-row" style="margin-bottom:0">
        <a class="btn ${doneToday ? '' : 'btn-primary '}btn-small" href="#/taeglich">${esc(doneToday ? t('daily.title') : t('home.daily.action'))}</a>
        ${AUF_WELLAPPS ? '' : `<a class="btn btn-small" href="#/duell">${esc(t('home.daily.duel'))}</a>`}
      </div>
    </section>

    <div class="home-random">
      ${ev ? `
      <section class="card random-card" style="--epoch-color:${epoch?.color}">
        <div class="muted">${esc(t('home.random.kicker'))}</div>
        <h3><a href="#/ereignis/${ev.id}">${esc(ev.title)}</a></h3>
        <div class="meta-row"><span class="chip">${esc(formatRange(ev.year, ev.endYear, ev.approx))}</span>${regionChip(ev.regionId)}${epochChip(ev.epochId)}</div>
        <p class="muted">${esc(ev.summary)}</p>
        <div class="btn-row" style="margin-bottom:0"><a class="btn btn-small" href="#/ereignis/${ev.id}">${esc(t('home.random.more'))}</a><button type="button" class="btn btn-small" id="random-again">${esc(t('home.random.again'))}</button></div>
      </section>` : ''}
    </div>

    <section class="section">
      ${sectionHead(t('home.section.epochs'), null, `<a href="#/epochen">${esc(t('home.showall'))}</a>`)}
      <div class="epoch-scroller">${DB.epochs.map(epochCard).join('')}</div>
    </section>

    <section class="section">
      ${sectionHead(t('home.section.reference'))}
      <div class="card-grid">
        <a class="card card-link hub-card" href="#/glossar"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-glossary"/></svg><span><span class="title">${esc(t('home.hub.glossary.title'))}</span><span class="sub">${esc(t('home.hub.glossary.sub', { terms: plural(DB.glossary.length, 'unit.term') }))}</span></span></a>
        <a class="card card-link hub-card" href="#/suche"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-search"/></svg><span><span class="title">${esc(t('home.hub.search.title'))}</span><span class="sub">${esc(t('home.hub.search.sub'))}</span></span></a>
        <a class="card card-link hub-card" href="#/lesezeichen"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-bookmark"/></svg><span><span class="title">${esc(t('home.hub.bookmarks.title'))}</span><span class="sub">${esc(t('home.hub.bookmarks.sub'))}</span></span></a>
      </div>
    </section>
  `;

  el.querySelector('#random-again')?.addEventListener('click', () => {
    render(el, params, ctx);
    el.querySelector('#random-again')?.focus({ preventScroll: true });
  });
  el.querySelector('#install-now')?.addEventListener('click', () => window.wgInstall?.prompt());
  el.querySelector('#ios-hint-close')?.addEventListener('click', () => {
    dismissInstallHint();
    el.querySelector('#ios-hint')?.remove();
  });
  if (onInstallable) document.removeEventListener('wg:installable', onInstallable);
  onInstallable = () => { if (location.hash === '#/' || location.hash === '') render(el, params, ctx); };
  document.addEventListener('wg:installable', onInstallable, { once: true });
  return () => { document.removeEventListener('wg:installable', onInstallable); onInstallable = null; };
}
