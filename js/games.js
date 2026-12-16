// DOM-freie Logik für die Spiele „Zeitleiste sortieren“, „Jahr schätzen“ und „Wer bin ich?“.
import { shuffle } from './quiz.js';

export const SORT_ROUNDS = 5;
export const SORT_SIZE = 5;
export const YEAR_ROUNDS = 10;
export const WHO_ROUNDS = 5;
export const WHO_MAX_HINTS = 5;
const NOW = 2026;

// ---------- Zeitleiste sortieren ----------

// k Ereignisse mit unterschiedlichen Jahren, die mindestens minGap Jahre auseinanderliegen.
export function pickSortRound(events, rng = Math.random, k = SORT_SIZE, minGap = 5) {
  const chosen = [];
  for (const ev of shuffle(events, rng)) {
    if (chosen.every((c) => Math.abs(c.year - ev.year) >= minGap)) chosen.push(ev);
    if (chosen.length === k) break;
  }
  if (chosen.length < k) return null;
  return { shown: chosen, solution: [...chosen].sort((a, b) => a.year - b.year).map((e) => e.id) };
}

// Wie viele Ereignisse stehen an der richtigen Stelle?
export function scoreOrder(orderIds, solutionIds) {
  return orderIds.reduce((n, id, i) => n + (solutionIds[i] === id ? 1 : 0), 0);
}

export function moveItem(list, from, to) {
  const a = [...list];
  if (to < 0 || to >= a.length || from === to) return a;
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
}

// ---------- Jahr schätzen ----------

// Wichtige Ereignisse mit genauem Jahr bevorzugen; sehr frühe Ereignisse sind immer ungefähr.
export function pickYearRound(events, rng = Math.random, n = YEAR_ROUNDS) {
  const pool = events.filter((e) => e.importance >= 2 && (!e.approx || e.year < -3000));
  return shuffle(pool, rng).slice(0, n);
}

// Halbwertsbreite der Wertung: je länger her, desto großzügiger.
export function yearTolerance(year) {
  return Math.max(5, Math.abs(NOW - year) * 0.05);
}

// 100 Punkte für das genaue Jahr (bei Zeiträumen: jedes Jahr darin),
// 50 bei einer Abweichung von yearTolerance(year).
export function scoreYearGuess(guess, year, endYear = null) {
  if (!Number.isFinite(guess)) return 0;
  const end = Number.isFinite(endYear) && endYear > year ? endYear : year;
  const d = guess < year ? year - guess : guess > end ? guess - end : 0;
  return Math.round(100 * Math.pow(0.5, d / yearTolerance(year)));
}

// Eingabe (positive Zahl + Zeitrechnung) in ein Jahr umrechnen; kein Jahr 0.
export function toYear(value, bc) {
  const n = Math.abs(Math.round(Number(value)));
  if (!Number.isFinite(n) || n === 0) return NaN;
  return bc ? -n : n;
}

// ---------- Wer bin ich? ----------

// Personen mit genug Angaben für Hinweise.
export function whoPool(persons) {
  return persons.filter((p) => p.role && p.epochId && p.regionId);
}

// Vier Antwortmöglichkeiten: die gesuchte Person und drei andere, bevorzugt aus derselben Epoche.
export function pickWhoRound(persons, rng = Math.random, n = WHO_ROUNDS) {
  const pool = whoPool(persons);
  return shuffle(pool, rng).slice(0, n).map((target) => {
    const same = shuffle(pool.filter((p) => p.id !== target.id && p.epochId === target.epochId), rng);
    const other = shuffle(pool.filter((p) => p.id !== target.id && p.epochId !== target.epochId), rng);
    const distract = [...same, ...other].slice(0, 3);
    return { target, options: shuffle([target, ...distract], rng) };
  });
}

// Weniger Hinweise = mehr Punkte (5 bei einem Hinweis, 1 bei allen).
export function whoPoints(hintsShown, correct) {
  if (!correct) return 0;
  return Math.max(1, WHO_MAX_HINTS + 1 - hintsShown);
}

// ---------- Wahr oder falsch (seit 1.6) ----------
// Aussagen werden aus den Daten gebaut, nicht von Hand geschrieben: Sie gibt es damit in jeder
// Sprache, und jede Aussage stimmt nachweislich mit den Inhalten der App überein.
export const TF_SECONDS = 60;

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

// Verschiebung einer Jahreszahl für eine falsche Aussage: je älter, desto gröber.
export function tfShift(year, rng = Math.random) {
  const a = Math.abs(year);
  const [lo, hi] = year >= 1500 ? [5, 60] : year >= 500 ? [25, 150] : a <= 3000 ? [60, 400] : [500, 2000];
  const step = year >= 1500 ? 1 : 5;
  const d = Math.max(lo, Math.round((lo + rng() * (hi - lo)) / step) * step);
  let out = year + (rng() < 0.5 ? -d : d);
  if (year > 0 && out <= 0) out = year + d; // nie von n. Chr. nach v. Chr. kippen
  if (year >= 1500 && out > NOW) out = year - d; // keine Zukunft
  if (year < 0 && out >= 0) out = year - d;
  return out;
}

// Eine Aussage: { kind, truth, ... }. kind: 'year' | 'order' | 'epoch'.
export function tfStatement({ events, persons, epochs }, rng = Math.random) {
  const dated = events.filter((e) => !e.approx && e.year >= -3000);
  const people = persons.filter((p) => p.epochId);
  const kinds = [];
  if (dated.length) kinds.push('year', 'year');
  if (dated.length >= 2) kinds.push('order');
  if (people.length && epochs.length >= 5) kinds.push('epoch');
  const kind = pick(kinds, rng);
  const truth = rng() < 0.5;
  if (kind === 'year') {
    const ev = pick(dated, rng);
    return { kind, truth, event: ev, year: truth ? ev.year : tfShift(ev.year, rng) };
  }
  if (kind === 'order') {
    for (let i = 0; i < 40; i++) {
      const a = pick(dated, rng); const b = pick(dated, rng);
      if (Math.abs(a.year - b.year) < 30) continue;
      const [early, late] = a.year < b.year ? [a, b] : [b, a];
      // Aussage: „first geschah vor second“.
      return truth ? { kind, truth, first: early, second: late } : { kind, truth, first: late, second: early };
    }
    const ev = pick(dated, rng);
    return { kind: 'year', truth: true, event: ev, year: ev.year };
  }
  const p = pick(people, rng);
  const own = epochs.find((e) => e.id === p.epochId);
  // Falsche Epoche nur, wenn sie zeitlich klar außerhalb des Lebens liegt (mind. 50 Jahre):
  // Viele Epochen überlappen sich (Regionen), eine bloß andere Epoche wäre oft nicht eindeutig falsch.
  const life = [p.born ?? p.died, p.died ?? p.born];
  const far = life[0] === null || life[0] === undefined ? []
    : epochs.filter((e) => e.id !== p.epochId && (e.end < life[0] - 50 || e.start > life[1] + 50));
  if (truth || !far.length) return { kind, truth: true, person: p, epoch: own };
  return { kind, truth: false, person: p, epoch: pick(far, rng), correct: own };
}

// Erste Aussagen einer Runde; Wiederholungen derselben Person/desselben Ereignisses vermeiden.
export function tfKey(s) {
  return s.kind === 'year' ? `y:${s.event.id}` : s.kind === 'order' ? `o:${[s.first.id, s.second.id].sort().join()}` : `e:${s.person.id}`;
}
