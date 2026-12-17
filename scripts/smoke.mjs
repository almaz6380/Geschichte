// Browser-Smoke-Test mit Playwright und dem vorinstallierten Chromium.
// Startet einen statischen Server, prüft Routen, Suche, Quiz, Lesezeichen, Themen, Glossar,
// Regionen und Offline-Betrieb. Aufruf: node scripts/smoke.mjs   (Screenshots in .playwright-out/)
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8765);
const BASE = `http://127.0.0.1:${PORT}/`;
const OUT = path.join(ROOT, '.playwright-out');
mkdirSync(OUT, { recursive: true });

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  try { return require('playwright'); } catch { /* weiter */ }
  const globalRoot = execSync('npm root -g').toString().trim();
  return createRequire(path.join(globalRoot, 'x.js'))('playwright');
}

const SERVE_DIR = process.env.SMOKE_DIR ? path.resolve(ROOT, process.env.SMOKE_DIR) : ROOT;
const OFFLINE = !process.env.SMOKE_DIR; // www/ hat keinen Service Worker (nativer Wrapper)
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SERVE_DIR, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
// Feste Sprache, damit der Test unabhängig von der Browsersprache immer dieselbe Fassung prüft.
const LOCALE = process.env.SMOKE_LOCALE || 'de-DE';
// Die wenigen Prüfungen, die auf konkreten Text zugreifen, je Sprache.
const TEXTS = {
  de: { romTitle: 'Römische', searchTerm: 'Absolutismus', glossaryFilter: 'republik', bestScore: 'Bestwert' },
  en: { romTitle: 'Roman', searchTerm: 'Absolutism', glossaryFilter: 'republic', bestScore: 'Best score' },
};
const TEXT = TEXTS[LOCALE.slice(0, 2).toLowerCase()] || TEXTS.de;
const failures = [];
const check = (cond, msg) => { if (cond) console.log('  ok  ', msg); else { console.log('  FAIL', msg); failures.push(msg); } };
const count = async (page, sel) => (await page.$$(sel)).length;

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'allow', locale: LOCALE });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  console.log('Startseite');
  await page.goto(BASE + '#/', { waitUntil: 'networkidle' });
  await page.waitForSelector('.epoch-card');
  check((await count(page, '.epoch-card')) === 25, 'Startseite zeigt 25 Epochen-Karten (Zeitreise)');
  check(!!(await page.$('.home-hero .btn-primary')), 'Startseite hat den Knopf „Zeitreise starten“');
  check(!!(await page.$('.rank-card')), 'Startseite zeigt den Rang');
  await page.screenshot({ path: path.join(OUT, 'home-mobile.png') });

  console.log('Epochen');
  await page.goto(BASE + '#/epochen'); await page.waitForSelector('.epoch-tile');
  check((await count(page, '.epoch-tile')) === 25, 'Epochenliste zeigt genau 25 Kacheln');

  console.log('Epoche Rom (Gliederung)');
  await page.goto(BASE + '#/epoche/rom'); await page.waitForSelector('.hero h1');
  check((await page.textContent('.hero h1')).includes(TEXT.romTitle), 'Epochen-Artikel Rom hat Titel');
  check((await count(page, '.toc a[data-anchor]')) >= 6, 'Inhaltsverzeichnis mit ≥ 6 Einträgen');
  check(!!(await page.$('.keyfacts')), '„Auf einen Blick“-Box vorhanden');
  check((await count(page, '.article-body article.section')) >= 4, '4 Themenabschnitte vorhanden');
  check((await count(page, '.century-group')) >= 3, 'Ereignisse nach Jahrhundert gruppiert');
  check((await count(page, '.person-card')) >= 8, 'Personen als Karten (≥ 8)');
  check((await count(page, '.term')) >= 5, 'Begriffe der Epoche (≥ 5)');
  const allEv = await count(page, '#events-box .list-item');
  await page.check('#only-milestones');
  const msEv = await count(page, '#events-box .list-item');
  check(msEv > 0 && msEv < allEv, `Meilenstein-Umschalter reduziert ${allEv} → ${msEv}`);
  await page.click('.toc a[data-anchor="folgen"]');
  await page.waitForTimeout(500);
  check((await page.evaluate(() => window.scrollY)) > 300, 'Inhaltsverzeichnis-Anker scrollt');
  await page.screenshot({ path: path.join(OUT, 'epoch-rom.png'), fullPage: true });

  console.log('Lesezeichen');
  await page.goto(BASE + '#/epoche/rom'); await page.waitForSelector('[data-bm-type="epoch"]');
  await page.click('[data-bm-type="epoch"]');
  check((await page.getAttribute('[data-bm-type="epoch"]', 'aria-pressed')) === 'true', 'Lesezeichen-Button aktiv');
  await page.reload(); await page.waitForSelector('[data-bm-type="epoch"]');
  check((await page.getAttribute('[data-bm-type="epoch"]', 'aria-pressed')) === 'true', 'Lesezeichen überlebt Reload');
  await page.goto(BASE + '#/lesezeichen'); await page.waitForSelector('.epoch-tile');
  check((await count(page, '.epoch-tile')) === 1, 'Lesezeichen-Seite zeigt gemerkte Epoche');

  console.log('Ereignis und Person');
  await page.goto(BASE + '#/ereignis/ermordung-caesars'); await page.waitForSelector('h1');
  check((await page.textContent('h1')).includes('Caesar'), 'Ereignisseite rendert');
  check((await count(page, '.person-card')) >= 1, 'Ereignis zeigt beteiligte Personen');
  await page.click('.person-card'); await page.waitForSelector('.person-head h1');
  check((await page.textContent('.person-head h1')).length > 3, 'Personenseite rendert');

  console.log('Rang & Erfolge');
  await page.goto(BASE + '#/erfolge'); await page.waitForSelector('.ach');
  check((await count(page, '.ach')) === 14, 'Erfolge-Seite zeigt 14 Erfolge');
  check((await count(page, '.rank-list li')) === 7, 'Erfolge-Seite zeigt 7 Ränge');

  console.log('Wahr oder falsch');
  await page.goto(BASE + '#/spiel/wahr-falsch'); await page.waitForSelector('#game-start');
  await page.click('#game-start'); await page.waitForSelector('.tf-claim');
  const vorher = await page.textContent('.tf-claim');
  await page.click('#tf-yes'); await page.waitForTimeout(1500);
  check(!!(await page.$('.tf-claim')) && (await page.textContent('.tf-claim')) !== vorher, 'Wahr oder falsch zeigt nach der Antwort eine neue Aussage');

  console.log('Zeitleiste');
  await page.goto(BASE + '#/zeitleiste'); await page.waitForSelector('.tl-event');
  const allCount = await count(page, '.tl-event');
  check(allCount >= 200, `Zeitleiste zeigt ${allCount} Ereignisse (≥ 200)`);
  check((await count(page, '.tl-century')) >= 10, 'Jahrhundert-Marker vorhanden');
  await page.click('#tl-region-filter [data-id="asien"]'); await page.waitForTimeout(100);
  const asienCount = await count(page, '.tl-event');
  check(asienCount > 0 && asienCount < allCount, `Regionsfilter Asien reduziert auf ${asienCount}`);
  check(page.url().includes('region=asien'), 'Filter steht in der URL');
  await page.check('#tl-milestones'); await page.waitForTimeout(100);
  check((await count(page, '.tl-event')) < asienCount, 'Meilenstein-Filter reduziert weiter');
  await page.goto(BASE + '#/zeitleiste?epoche=rom&region=&meilensteine=0'); await page.waitForSelector('.tl-event');
  check((await count(page, '.tl-epoch')) === 1, 'Deep-Link auf Epoche filtert Zeitleiste');
  await page.screenshot({ path: path.join(OUT, 'timeline-mobile.png') });

  console.log('Suche');
  await page.goto(BASE + '#/suche?q=Napoleon'); await page.waitForSelector('#search-results .list-item');
  check((await count(page, '#search-results .list-item')) > 0, 'Suche „Napoleon“ liefert Treffer');
  await page.fill('#search-input', TEXT.searchTerm); await page.waitForTimeout(300);
  check(!!(await page.$('#search-results .badge-term')), 'Suche findet Glossarbegriff');
  check((await count(page, '#search-types .chip-btn')) >= 2, 'Typ-Filter in der Suche');

  console.log('Glossar');
  await page.goto(BASE + '#/glossar'); await page.waitForSelector('.term');
  const termCount = await count(page, '.term');
  check(termCount >= 60, `Glossar zeigt ${termCount} Begriffe (≥ 60)`);
  check((await count(page, '.letter-bar a')) >= 10, 'Buchstaben-Sprungleiste');
  await page.fill('#gl-input', TEXT.glossaryFilter); await page.waitForTimeout(250);
  check((await count(page, '.term')) < termCount && (await count(page, '.term')) > 0, 'Glossar-Filter funktioniert');
  await page.goto(BASE + '#/glossar/prinzipat'); await page.waitForSelector('.term-highlight');
  check(!!(await page.$('#term-prinzipat.term-highlight')), 'Deep-Link auf Begriff hebt hervor');

  console.log('Regionen');
  await page.goto(BASE + '#/regionen'); await page.waitForSelector('.region-tile');
  check((await count(page, '.region-tile')) === 7, 'Regionen-Übersicht zeigt 7 Kontinente');
  await page.goto(BASE + '#/region/afrika'); await page.waitForSelector('.hero h1');
  check((await count(page, '.list-item')) >= 10, 'Region Afrika hat ≥ 10 Ereignisse');
  check((await count(page, '.person-card')) >= 3, 'Region Afrika hat Personen');

  console.log('Themen');
  await page.goto(BASE + '#/themen'); await page.waitForTimeout(300);
  const themeTiles = await count(page, '.theme-tile');
  if (themeTiles > 0) {
    check(themeTiles >= 8, `Themen-Übersicht zeigt ${themeTiles} Themen`);
    await page.click('.theme-tile'); await page.waitForSelector('.hero h1');
    check((await count(page, '.list-item')) >= 8, 'Thema zeigt ≥ 8 Ereignisse');
    check((await count(page, '.group')) >= 3, 'Thema gruppiert nach Epochen');
    await page.screenshot({ path: path.join(OUT, 'theme.png'), fullPage: true });
  } else {
    console.log('  (Themen noch nicht vorhanden – übersprungen)');
  }

  console.log('Mehr');
  await page.goto(BASE + '#/mehr'); await page.waitForSelector('.hub-card');
  check((await count(page, '.hub-card')) === 6, 'Mehr-Seite zeigt 6 Bereiche');
  check((await page.textContent('.about')).includes('Version'), 'Über die App vorhanden');
  check((await page.getAttribute('.bottom-nav a[data-nav="mehr"]', 'aria-current')) === 'page', 'Bottom-Nav markiert „Mehr“');
  await page.screenshot({ path: path.join(OUT, 'more.png') });

  console.log('Quiz');
  await page.goto(BASE + '#/quiz'); await page.waitForSelector('.quiz-mode-card');
  check((await count(page, '.quiz-mode-card')) === 26, 'Quiz-Übersicht zeigt 26 Modi');
  await page.goto(BASE + '#/quiz/rom'); await page.waitForSelector('.quiz-choice');
  check(!!(await page.$('.quiz-sub .badge')), 'Schwierigkeits-Badge sichtbar');
  for (let i = 0; i < 40; i++) {
    const nextBtn = await page.$('#quiz-next');
    if (nextBtn) { await nextBtn.click(); await page.waitForTimeout(40); continue; }
    const choice = await page.$('.quiz-choice:not(:disabled)');
    if (!choice) break;
    await choice.click(); await page.waitForTimeout(40);
  }
  await page.waitForSelector('.quiz-score');
  check(/\d+ \/ 10/.test(await page.textContent('.quiz-score')), 'Quiz-Auswertung nach 10 Fragen');
  await page.goto(BASE + '#/quiz'); await page.waitForSelector('.quiz-mode-card');
  check((await page.textContent('body')).includes(TEXT.bestScore), 'Bestwert wird gespeichert');
  await page.screenshot({ path: path.join(OUT, 'quiz.png') });

  console.log('Spielmodi');
  await page.goto(BASE + '#/quiz'); await page.waitForSelector('.game-card');
  check((await count(page, '.game-card')) >= 7, 'Quiz-Übersicht zeigt ≥ 7 Spielmodi');
  // Klickt sich durch einen Fragenablauf (Antwort wählen, weiter) bis zur Auswertung.
  const playThrough = async (p, max = 60) => {
    for (let i = 0; i < max; i++) {
      if (await p.$('.quiz-score')) return true;
      const btn = await p.$('#quiz-next, #hs-ready');
      if (btn) { await btn.click(); await p.waitForTimeout(30); continue; }
      const choice = await p.$('.quiz-choice:not(:disabled)');
      if (!choice) break;
      await choice.click(); await p.waitForTimeout(30);
    }
    return !!(await p.$('.quiz-score'));
  };

  await page.goto(BASE + '#/taeglich'); await page.click('#daily-start');
  check(await playThrough(page), 'Tägliche Challenge: Runde bis zur Auswertung');
  check(/\d+ \/ 5/.test(await page.textContent('.quiz-score')), 'Tägliche Challenge hat 5 Fragen');
  await page.goto(BASE + '#/taeglich'); await page.waitForSelector('#daily-share');
  check(!(await page.$('#daily-start')), 'Tägliche Challenge nur einmal pro Tag');

  await page.goto(BASE + '#/duell'); await page.fill('#duel-name', 'Alex'); await page.click('#duel-start');
  check(await playThrough(page), 'Duell: Runde bis zur Auswertung');
  const duelHash = await page.evaluate(() => location.hash);
  check(/^#\/duell\?d=[\w-]+$/.test(duelHash), 'Duell: Link steht in der Adresse');
  const friend = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: LOCALE });
  friend.on('pageerror', (e) => errors.push(String(e)));
  await friend.goto(BASE + duelHash); await friend.waitForSelector('#duel-join');
  check((await count(friend, '.duel-rows li')) === 1, 'Duell-Link zeigt den Herausforderer');
  await friend.fill('#duel-name', 'Sam'); await friend.click('#duel-join');
  await friend.waitForSelector('.quiz-question');
  check(await playThrough(friend), 'Duell: Freund spielt dieselbe Runde');
  check((await count(friend, '.duel-rows li')) === 2, 'Duell: Vergleich zeigt beide Spieler');
  const replyHash = await friend.evaluate(() => location.hash);
  await page.goto(BASE + replyHash); await page.waitForSelector('.duel-rows li');
  check((await count(page, '.duel-rows li')) === 2 && !!(await page.$('#duel-share')), 'Duell: Antwort-Link zeigt dem Herausforderer beide Ergebnisse');
  await page.goto(BASE + '#/duell?d=kaputt'); await page.waitForSelector('.empty');
  check(true, 'Duell: kaputter Link zeigt Hinweis');
  await friend.close();

  await page.goto(BASE + '#/duell/lokal'); await page.waitForSelector('.hs-name');
  const names = await page.$$('.hs-name'); await names[0].fill('Ana'); await names[1].fill('Ben');
  await page.click('#hs-start');
  check(await playThrough(page, 80), 'Lokales Duell bis zur Rangliste');

  await page.goto(BASE + '#/spiel/zeitleiste'); await page.click('#game-start'); await page.waitForSelector('.sort-pick');
  for (let r = 0; r < 5; r++) {
    await page.click('.sort-down[data-i="0"]');
    await page.click('#sort-check'); await page.waitForSelector('.sort-item.ok, .sort-item.nok');
    await page.click('#sort-check'); await page.waitForTimeout(30);
  }
  check(/\d+ \/ 25/.test(await page.textContent('.quiz-score')), 'Zeitleiste sortieren: 5 Runden bis zur Wertung');

  await page.goto(BASE + '#/spiel/jahr'); await page.click('#game-start');
  for (let r = 0; r < 10; r++) {
    await page.fill('#year-input', '1500'); await page.press('#year-input', 'Enter');
    await page.waitForSelector('#quiz-next'); await page.click('#quiz-next');
  }
  check(/\d+ \/ 1000/.test(await page.textContent('.quiz-score')), 'Jahr schätzen: 10 Fragen bis zur Wertung');

  await page.goto(BASE + '#/wer-bin-ich'); await page.click('#game-start'); await page.waitForSelector('.who-hints li');
  await page.click('#who-more');
  check((await count(page, '.who-hints li')) === 2, 'Wer bin ich: weiterer Hinweis');
  check(await playThrough(page), 'Wer bin ich: Runde bis zur Wertung');

  await page.goto(BASE + '#/karten'); await page.click('.deck-start[data-deck="terms"]');
  for (let i = 0; i < 20 && (await page.$('#card-flip')); i++) { await page.click('#card-flip'); await page.click(i % 2 ? '#card-no' : '#card-yes'); }
  check(!!(await page.$('.quiz-score')), 'Karteikarten: Stapel bis zum Ende');
  await page.click('.quiz-result a[href="#/karten"]'); await page.waitForSelector('.deck-card');
  check(/[1-9]/.test(await page.textContent('.deck-card .muted')), 'Karteikarten: Lernstand gespeichert');

  await page.goto(BASE + '#/quiz'); await page.waitForSelector('.game-card');
  if (await page.$('a[href="#/quiz/fehler"]')) {
    await page.click('a[href="#/quiz/fehler"]'); await page.waitForSelector('.quiz-choice');
    check(await playThrough(page), 'Fehler wiederholen: Runde bis zur Auswertung');
  }
  await page.goto(BASE + '#/quiz'); await page.waitForSelector('.game-card');
  await page.screenshot({ path: path.join(OUT, 'games.png') });

  console.log('Theme');
  await page.click('#theme-btn'); await page.click('#theme-btn');
  check((await page.getAttribute('html', 'data-theme')) === 'dark', 'Theme-Umschalter setzt dunkles Schema');
  await page.goto(BASE + '#/epoche/mittelalter'); await page.waitForSelector('.hero h1');
  await page.screenshot({ path: path.join(OUT, 'epoch-dark.png') });

  if (OFFLINE) {
  console.log('Offline');
  await page.goto(BASE + '#/', { waitUntil: 'networkidle' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.goto(BASE + '#/epoche/rom', { waitUntil: 'load' }).catch(() => {});
  await page.waitForSelector('.hero h1', { timeout: 10000 }).catch(() => {});
  check(!!(await page.$('.hero h1')), 'App lädt offline (Service Worker)');
  await page.goto(BASE + 'impressum.html').catch(() => {});
  check((await page.textContent('h1').catch(() => '')).includes('Impressum'), 'Impressum offline erreichbar (nicht die App-Startseite)');
  await context.setOffline(false);
  }

  console.log('Regressionen');
  await page.goto(BASE + '#/zeitleiste?epoche=urgeschichte'); await page.waitForSelector('.tl-event');
  const tlLinks = await page.$$eval('.tl-event', (x) => x.map((a) => a.getAttribute('href')));
  check(tlLinks.length > 0 && new Set(tlLinks).size === tlLinks.length, 'Zeitleiste zeigt jedes Ereignis genau einmal');
  await page.goto(BASE + '#/person/%E0%A4'); await page.waitForTimeout(300);
  check(!(await page.$('#view .loading')), 'Kaputter Link bleibt nicht beim Laden hängen');
  await page.goto(BASE + '#/epochen'); await page.waitForSelector('h1');
  await page.focus('.skip-link'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  check((await page.evaluate(() => location.hash)) === '#/epochen', 'Skip-Link wechselt nicht die Seite');

  console.log('Desktop');
  const desk = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: LOCALE });
  await desk.goto(BASE + '#/zeitleiste'); await desk.waitForSelector('.tl-event');
  await desk.screenshot({ path: path.join(OUT, 'timeline-desktop.png') });
  await desk.goto(BASE + '#/epoche/rom'); await desk.waitForSelector('.hero h1');
  check((await desk.evaluate(() => getComputedStyle(document.querySelector('.toc')).position)) === 'sticky', 'Desktop: Inhaltsverzeichnis ist sticky');
  check(await desk.isVisible('.top-nav a[href="#/mehr"]'), 'Desktop: „Mehr“ (Datenschutz, Impressum) in der Navigation');
  for (const w of [768, 1024]) {
    await desk.setViewportSize({ width: w, height: 800 }); await desk.waitForTimeout(100);
    const over = await desk.evaluate(() => { const h = document.querySelector('.app-header'); return h.scrollWidth > h.clientWidth + 1; });
    check(!over, `Kopfzeile passt bei ${w}px`);
  }
  await desk.setViewportSize({ width: 1280, height: 800 });
  await desk.screenshot({ path: path.join(OUT, 'epoch-desktop.png') });
  await desk.goto(BASE + '#/'); await desk.waitForSelector('.epoch-card');
  await desk.screenshot({ path: path.join(OUT, 'home-desktop.png') });

  console.log('Kein horizontales Scrollen (360px)');
  const narrow = await browser.newPage({ viewport: { width: 360, height: 740 }, locale: LOCALE });
  for (const route of ['#/', '#/epoche/rom', '#/zeitleiste', '#/quiz', '#/suche?q=rom', '#/glossar', '#/regionen', '#/mehr', '#/themen', '#/duell', '#/duell/lokal', '#/taeglich', '#/karten', '#/spiel/zeitleiste', '#/spiel/jahr', '#/wer-bin-ich', '#/spiel/wahr-falsch', '#/erfolge']) {
    await narrow.goto(BASE + route); await narrow.waitForTimeout(400);
    const over = await narrow.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check(!over, `kein horizontaler Overflow auf ${route}`);
  }

  check(errors.length === 0, `keine Konsolen-/Seitenfehler${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) {
  failures.push('Ausnahme: ' + e.message);
  console.error(e);
} finally {
  await browser.close();
  server.kill();
}

if (failures.length) {
  console.log(`\n${failures.length} Prüfungen fehlgeschlagen.`);
  process.exit(1);
}
console.log('\nSmoke-Test erfolgreich. Screenshots in .playwright-out/');
