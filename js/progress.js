// Fortschritt zum Sammeln (seit 1.6): Sterne je Epoche, Rang, Erfolge.
// DOM-frei; alles wird aus vorhandenen Spielständen abgeleitet, nichts doppelt gespeichert.
// Gemerkt wird nur, welche Erfolge schon gemeldet wurden (store: 'ach.seen').

// Sterne aus dem besten Quiz-Ergebnis einer Epoche: 50 % → 1, 80 % → 2, alles richtig → 3.
export function starsFor(p) {
  if (!p || !p.total) return 0;
  const r = (Number(p.best) || 0) / p.total;
  if (r >= 1) return 3;
  if (r >= 0.8) return 2;
  if (r >= 0.5) return 1;
  return 0;
}

export function starsByEpoch(epochIds, progress) {
  return Object.fromEntries(epochIds.map((id) => [id, starsFor(progress[id])]));
}

export function totalStars(epochIds, progress) {
  return epochIds.reduce((n, id) => n + starsFor(progress[id]), 0);
}

// Ränge nach Gesamtsternen (bei 25 Epochen höchstens 75). Texte: rank.<key>.
export const RANKS = [
  { key: 'novice', min: 0 },
  { key: 'apprentice', min: 3 },
  { key: 'pupil', min: 10 },
  { key: 'expert', min: 20 },
  { key: 'scholar', min: 35 },
  { key: 'historian', min: 55 },
  { key: 'master', min: 75 },
];

// { rank, next, toNext } – next ist null beim höchsten Rang.
export function rankFor(stars, ranks = RANKS) {
  let i = 0;
  while (i + 1 < ranks.length && stars >= ranks[i + 1].min) i++;
  const next = ranks[i + 1] || null;
  return { rank: ranks[i], index: i, next, toNext: next ? next.min - stars : 0 };
}

// Erfolge: id, Symbol, Prüfung auf einer Zusammenfassung der Spielstände (siehe collectStats).
// Texte: ach.<id>.title / ach.<id>.text.
export const ACHIEVEMENTS = [
  { id: 'firstQuiz', icon: '🎓', test: (s) => s.quizAttempts >= 1 },
  { id: 'firstStar', icon: '⭐', test: (s) => s.stars >= 1 },
  { id: 'threeStars', icon: '🌟', test: (s) => s.perfectEpochs >= 1 },
  { id: 'tenEpochs', icon: '🗺️', test: (s) => s.starredEpochs >= 10 },
  { id: 'allEpochs', icon: '🌍', test: (s) => s.starredEpochs >= s.epochCount },
  { id: 'master', icon: '👑', test: (s) => s.perfectEpochs >= s.epochCount },
  { id: 'streak3', icon: '🔥', test: (s) => s.bestStreak >= 3 },
  { id: 'streak7', icon: '📅', test: (s) => s.bestStreak >= 7 },
  { id: 'streak30', icon: '🏆', test: (s) => s.bestStreak >= 30 },
  { id: 'sorter', icon: '↕️', test: (s) => s.sortBest >= 20 },
  { id: 'truefalse', icon: '⚡', test: (s) => s.tfBest >= 20 },
  { id: 'cards', icon: '🗂️', test: (s) => s.cardsLearned >= 50 },
  { id: 'duel', icon: '⚔️', test: (s) => s.duels >= 1 },
  { id: 'bookmarks', icon: '🔖', test: (s) => s.bookmarks >= 10 },
];

export function unlocked(stats, list = ACHIEVEMENTS) {
  return list.filter((a) => a.test(stats)).map((a) => a.id);
}

// Erfolge, die noch nicht gemeldet wurden. Beim allerersten Aufruf (seen === null) wird
// nichts gemeldet: Wer schon lange spielt, soll nicht mit einem Schwall Meldungen begrüßt werden.
export function newlyUnlocked(stats, seen, list = ACHIEVEMENTS) {
  const now = unlocked(stats, list);
  if (!Array.isArray(seen)) return { fresh: [], seen: now };
  const known = new Set(seen);
  const fresh = now.filter((id) => !known.has(id));
  return { fresh, seen: [...known, ...fresh] };
}

// Zusammenfassung aus den gespeicherten Daten. Eingaben sind reine Werte, damit testbar.
export function collectStats({ epochIds, progress, daily, games, cards, duels, bookmarks }) {
  const stars = epochIds.map((id) => starsFor(progress[id]));
  const learned = Object.values(cards || {}).reduce(
    (n, deck) => n + Object.values(deck || {}).filter((c) => c && c.box >= 4).length, 0);
  const bm = bookmarks || {};
  return {
    epochCount: epochIds.length,
    stars: stars.reduce((a, b) => a + b, 0),
    starredEpochs: stars.filter((n) => n >= 1).length,
    perfectEpochs: stars.filter((n) => n >= 3).length,
    quizAttempts: Object.values(progress || {}).reduce((n, p) => n + (Number(p?.attempts) || 0), 0),
    bestStreak: Number(daily?.best) || 0,
    sortBest: Number(games?.sort?.best) || 0,
    tfBest: Number(games?.tf?.best) || 0,
    cardsLearned: learned,
    duels: Array.isArray(duels) ? duels.length : 0,
    bookmarks: ['epoch', 'event', 'person'].reduce((n, k) => n + (Array.isArray(bm[k]) ? bm[k].length : 0), 0),
  };
}
