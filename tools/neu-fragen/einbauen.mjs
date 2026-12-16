// Baut die neuen Fragen aus tools/neu-fragen/<epochId>.json in die App ein (Version 1.6):
//  1. data/de/quiz.json und data/en/quiz.json (deutscher bzw. englischer Text, gleiche Struktur),
//  2. Übersetzungsvorlagen translate/src/quiz.6NN.json (englisch) für die übrigen 13 Sprachen.
// Wiederholbar: Vorhandene Einträge mit derselben ID werden ersetzt.
//   node tools/neu-fragen/einbauen.mjs
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';

const neu = readdirSync('tools/neu-fragen').filter((f) => f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(readFileSync(`tools/neu-fragen/${f}`, 'utf8')));
const ids = new Set(neu.map((q) => q.id));
const nr = (id) => Number(id.slice(id.lastIndexOf('-') + 1));
const ordnen = (a, b) => (a.epochId < b.epochId ? -1 : a.epochId > b.epochId ? 1 : nr(a.id) - nr(b.id));

for (const lang of ['de', 'en']) {
  const p = `data/${lang}/quiz.json`;
  const alt = JSON.parse(readFileSync(p, 'utf8')).filter((q) => !ids.has(q.id));
  const dazu = neu.map((q) => ({
    id: q.id, epochId: q.epochId, question: q[lang].question, choices: q[lang].choices,
    answer: q.answer, explanation: q[lang].explanation, difficulty: q.difficulty,
  }));
  const alle = [...alt, ...dazu].sort(ordnen);
  writeFileSync(p, JSON.stringify(alle, null, 2) + '\n');
  console.log(`${p}: ${alle.length} Fragen`);
}

// Vorlagen: je Block 40 Fragen (240 Texte).
for (const f of readdirSync('translate/src').filter((x) => /^quiz\.6\d\d\.json$/.test(x))) rmSync(`translate/src/${f}`);
const BLOCK = 40;
for (let i = 0; i < neu.length; i += BLOCK) {
  const out = {};
  for (const q of neu.slice(i, i + BLOCK)) {
    out[`${q.id}#question`] = q.en.question;
    q.en.choices.forEach((c, j) => { out[`${q.id}#choices.${j}`] = c; });
    out[`${q.id}#explanation`] = q.en.explanation;
  }
  const name = `quiz.${600 + i / BLOCK}.json`;
  writeFileSync(`translate/src/${name}`, JSON.stringify(out, null, 2) + '\n');
}
console.log(`${neu.length} neue Fragen, ${Math.ceil(neu.length / BLOCK)} Übersetzungsblöcke`);
