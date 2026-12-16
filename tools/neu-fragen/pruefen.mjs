// Prüft tools/neu-fragen/<epochId>.json (Form, Anzahl, Schwierigkeit, Dubletten).
//   node tools/neu-fragen/pruefen.mjs <epochId> [weitere …]   oder ohne Argument: alle vorhandenen
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const alt = JSON.parse(readFileSync('data/de/quiz.json', 'utf8'));
const altFragen = new Set(alt.map((q) => q.question.trim().toLowerCase()));
// Erste freie Nummer je Epoche (manche Epochen hatten schon Nummern über 52).
const START = { 'kalter-krieg-gegenwart': 55 };
const ids = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync('tools/neu-fragen').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
let fehler = 0;
for (const ep of ids) {
  const f = `tools/neu-fragen/${ep}.json`;
  const err = (m) => { fehler++; console.log(`${ep}: ${m}`); };
  if (!existsSync(f)) { err('Datei fehlt'); continue; }
  let a; try { a = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err('kein gültiges JSON: ' + e.message); continue; }
  if (!Array.isArray(a) || a.length !== 28) err(`28 Fragen erwartet, ${a?.length}`);
  const diff = { 1: 0, 2: 0, 3: 0 }; const pos = [0, 0, 0, 0]; const gesehen = new Set();
  a.forEach((q, i) => {
    const want = `q-${ep}-${String((START[ep] || 53) + i).padStart(2, '0')}`;
    if (q.id !== want) err(`#${i}: id ${q.id}, erwartet ${want}`);
    if (q.epochId !== ep) err(`${q.id}: epochId`);
    if (![1, 2, 3].includes(q.difficulty)) err(`${q.id}: difficulty`); else diff[q.difficulty]++;
    if (![0, 1, 2, 3].includes(q.answer)) err(`${q.id}: answer`); else pos[q.answer]++;
    for (const l of ['de', 'en']) {
      const t = q[l];
      if (!t || typeof t.question !== 'string' || !t.question.trim()) { err(`${q.id}.${l}: question`); continue; }
      if (!Array.isArray(t.choices) || t.choices.length !== 4 || t.choices.some((c) => typeof c !== 'string' || !c.trim())) err(`${q.id}.${l}: 4 choices`);
      else if (new Set(t.choices.map((c) => c.trim().toLowerCase())).size !== 4) err(`${q.id}.${l}: Antworten nicht verschieden`);
      if (typeof t.explanation !== 'string' || !t.explanation.trim()) err(`${q.id}.${l}: explanation`);
    }
    const k = q.de?.question?.trim().toLowerCase();
    if (alt.some((x) => x.id === q.id && x.question !== q.de?.question)) err(`${q.id}: ID schon an eine andere Frage vergeben`);
    if (k && altFragen.has(k) && !alt.some((x) => x.id === q.id)) err(`${q.id}: wiederholt eine vorhandene Frage`);
    if (k && gesehen.has(k)) err(`${q.id}: doppelt`); gesehen.add(k);
  });
  if (diff[1] !== 9 || diff[2] !== 10 || diff[3] !== 9) err(`Schwierigkeit 9/10/9 erwartet, ${diff[1]}/${diff[2]}/${diff[3]}`);
  if (Math.max(...pos) > 12) err(`Lösung zu oft an derselben Stelle: ${pos.join('/')}`);
}
console.log(fehler ? `${fehler} Fehler` : 'OK');
process.exit(fehler ? 1 : 0);
