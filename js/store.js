// localStorage-Wrapper mit Namespace "wg." und Fehlertoleranz (z. B. privater Modus).
const PREFIX = 'wg.';
const memory = new Map();

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return memory.has(key) ? memory.get(key) : fallback;
  }
}

function write(key, value) {
  memory.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* Speicher nicht verfügbar – nur im Speicher halten */
  }
}

const listeners = new Set();
function emit(key) { for (const fn of listeners) fn(key); }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Sprache (null = noch keine Wahl getroffen, dann entscheidet die Gerätesprache)
export function getLangPref() { return read('lang', null); }
export function setLangPref(code) { write('lang', code); emit('lang'); }

// Theme
export function getTheme() { return read('theme', 'system'); }
export function setTheme(t) { write('theme', t); emit('theme'); }

// Lesezeichen: { epoch: [], event: [], person: [] }
const EMPTY_BM = () => ({ epoch: [], event: [], person: [] });
export function getBookmarks() {
  const bm = read('bookmarks', null);
  return bm && typeof bm === 'object' ? { ...EMPTY_BM(), ...bm } : EMPTY_BM();
}
export function isBookmarked(type, id) { return getBookmarks()[type]?.includes(id) ?? false; }
export function toggleBookmark(type, id) {
  const bm = getBookmarks();
  const list = bm[type] || [];
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1); else list.push(id);
  bm[type] = list;
  write('bookmarks', bm);
  emit('bookmarks');
  return i < 0;
}

// Quiz-Fortschritt: { [mode]: { best, total, attempts, lastScore, lastAt } }
export function getQuizProgress() { return read('quiz.progress', {}); }
export function saveQuizResult(mode, correct, total) {
  const all = getQuizProgress();
  const old = all[mode] || { best: 0, total, attempts: 0, lastScore: 0, lastAt: null };
  all[mode] = {
    best: Math.max(old.best, correct),
    total,
    attempts: old.attempts + 1,
    lastScore: correct,
    lastAt: new Date().toISOString(),
  };
  write('quiz.progress', all);
  emit('quiz');
  return all[mode];
}
export function resetQuizProgress() {
  write('quiz.progress', {});
  write('quiz.wrong', []);
  write('games.best', {});
  write('daily', null);
  write('cards', {});
  write('duels', []);
  emit('quiz');
}

// Falsch beantwortete Quizfragen (IDs) zum Wiederholen; richtig beantwortete fallen heraus.
const MAX_WRONG = 200;
export function getWrongIds() { const v = read('quiz.wrong', []); return Array.isArray(v) ? v : []; }
export function updateWrongIds(wrongIds = [], rightIds = []) {
  const right = new Set(rightIds);
  const list = getWrongIds().filter((id) => !right.has(id) && !wrongIds.includes(id));
  list.push(...wrongIds);
  write('quiz.wrong', list.slice(-MAX_WRONG));
}

// Bestwerte der Spiele: { [spiel]: { best, attempts } }
export function getGameBest() { return read('games.best', {}) || {}; }
export function saveGameScore(game, score) {
  const all = getGameBest();
  const old = all[game] || { best: 0, attempts: 0 };
  all[game] = { best: Math.max(old.best, score), attempts: old.attempts + 1 };
  write('games.best', all);
  return all[game];
}

// Tägliche Challenge: { lastDate, streak, best, history }
export function getDaily() { return read('daily', null); }
export function setDaily(state) { write('daily', state); emit('daily'); }

// Karteikarten: { [deck]: { [id]: { box, due } } }
export function getCards(deck) { return (read('cards', {}) || {})[deck] || {}; }
export function setCards(deck, state) {
  const all = read('cards', {}) || {};
  all[deck] = state;
  write('cards', all);
}

// Zuletzt verwendeter Spielername (Duelle)
export function getPlayerName() { return read('player.name', '') || ''; }
export function setPlayerName(name) { write('player.name', name); }

// Duelle per Link:zuletzt gespielte zuerst, höchstens 20.
export function getDuels() { const v = read('duels', []); return Array.isArray(v) ? v : []; }
export function saveDuelEntry(entry) {
  const list = getDuels().filter((d) => d.seed !== entry.seed);
  list.unshift(entry);
  write('duels', list.slice(0, 20));
}

// Zeitleisten-Filter merken
export function getTimelineFilters() { return read('timeline.filters', { epoch: '', region: '' }); }
export function setTimelineFilters(f) { write('timeline.filters', f); }

// Install-Hinweis ausgeblendet?
export function isInstallHintDismissed() { return read('install.dismissed', false); }
export function dismissInstallHint() { write('install.dismissed', true); }

// Alle gespeicherten Daten der App löschen (Lesezeichen, Quiz, Filter, Farbschema, Sprache, Hinweise).
export function resetAllData() {
  memory.clear();
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) localStorage.removeItem(k);
    }
  } catch {
    /* Speicher nicht verfügbar */
  }
  emit('reset');
}

// App teilen (seit 1.6): einmal am Ortstag 24 Stunden ohne Werbung. Belohnt wird nur das Teilen
// selbst, nie eine Installation oder Bewertung (Store-Regeln).
export const AD_FREE_MS = 24 * 60 * 60 * 1000;
export function getAdFreeUntil() { const v = read('adFreeUntil', 0); return typeof v === 'number' ? v : 0; }
export function isAdFree(now = Date.now()) { return now < getAdFreeUntil(); }
export function getShareDay() { return read('shareDay', null); }
export function grantShareReward(day, now = Date.now()) {
  write('adFreeUntil', now + AD_FREE_MS);
  write('shareDay', day);
  emit('adfree');
}

// Fortschritt zum Sammeln (seit 1.6): Alle Karteikarten-Fächer, gemeldete Erfolge.
export function getAllCards() { return read('cards', {}) || {}; }
export function getSeenAchievements() { return read('ach.seen', null); }
export function setSeenAchievements(ids) { write('ach.seen', ids); }
