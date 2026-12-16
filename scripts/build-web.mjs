// Stellt die Web-Fassung fuer oeffentliches Hosting in web/ zusammen.
//
//   node scripts/build-web.mjs              → web/ (GitHub Pages)
//   node scripts/build-web.mjs --wellapps   → wg/  (Upload auf WELLapps, ohne <noscript>-Umleitung)
//
// --- Wofuer (28.09.2026) -----------------------------------------------------
//
// Bis dahin lief die Web-Fassung auf Vercel. Am 28.09. hat Vercel den gesamten
// Account pausiert, weil eine ANDERE App des Kontos ihr Blob-Kontingent
// gesprengt hatte — die Geschichte-App war bloss Nachbar. Damit waren
// Datenschutzerklaerung und Impressum tot, und genau die stehen als
// Pflichtangaben in App Store Connect und sind aus der App heraus verlinkt.
//
// Diese App braucht keinen Server: kein api/, kein process.env, nur relative
// Pfade auf eigene Dateien. Sie laeuft auf jedem statischen Hoster. web/ ist
// genau das, was dorthin gehoert.
//
// ⚠ Unterschied zu build-www.mjs: Jenes baut fuer den NATIVEN Wrapper
// (Capacitor) und laesst den Service Worker bewusst weg, weil dort alle
// Dateien lokal liegen. Hier wird er gebraucht — die Web-Fassung soll offline
// funktionieren. Und der Marker data-native wird hier NICHT gesetzt.
import { rmSync, mkdirSync, cpSync, copyFileSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// --wellapps: Fassung fuer das Spieleportal WELLapps (07.12.2026). Gleicher Inhalt wie web/, aber ohne den
// <noscript>-Refresh auf wellapps.app/spiel/4 (die JS-Umleitung in index.html greift dort ohnehin nicht).
const WELLAPPS = process.argv.includes('--wellapps');
const OUT = path.join(ROOT, WELLAPPS ? 'wg' : 'web');

const ORDNER = ['css', 'js', 'data', 'icons', 'brand', 'images'];
const DATEIEN = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  // Die vier Rechtsseiten. Sie sind der Grund, warum diese Adresse nie wieder
  // ausfallen darf: Apple und Google verlangen sie als Pflichtangabe.
  'datenschutz.html',
  'impressum.html',
  'privacy.html',
  'imprint.html',
  'get.html',
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const d of ORDNER) cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });

const fehlend = [];
for (const f of DATEIEN) {
  if (!existsSync(path.join(ROOT, f))) { fehlend.push(f); continue; }
  copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
if (fehlend.length) {
  console.error(`FEHLER: Diese Dateien fehlen und wuerden auf der Seite ins Leere zeigen:\n  ${fehlend.join('\n  ')}`);
  process.exit(1);
}

// Umleitung auf WELLapps (07.12.2026): Das Skript dafuer steht in index.html und
// greift nur auf almaz6380.github.io. Hier kommt NUR fuer web/ der Fallback ohne
// JavaScript dazu (meta refresh in <noscript>) — www/ (native Apps) bekommt ihn nie.
if (!WELLAPPS) {
  const idx = path.join(OUT, 'index.html');
  const html = readFileSync(idx, 'utf8');
  const meta = '<noscript><meta http-equiv="refresh" content="0; url=https://wellapps.app/spiel/4"></noscript>';
  if (!html.includes('<meta charset="utf-8">')) { console.error('FEHLER: index.html ohne <meta charset>.'); process.exit(1); }
  writeFileSync(idx, html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  ' + meta));
}

// WELLapps-Fassung: Die Plattform nimmt hoechstens 30 MB je Spiel. Deshalb JSON ohne Einrueckung,
// das ungenutzte Quellbild icons/icon-source.png weg und die Sprachen aus NICHT_AUF_WELLAPPS (js/i18n.js)
// ohne Daten (die App bietet sie auf wellapps.app nicht an). Der Service Worker cacht nur, was da ist.
if (WELLAPPS) {
  const { NICHT_AUF_WELLAPPS } = await import('../js/i18n.js');
  for (const l of NICHT_AUF_WELLAPPS) rmSync(path.join(OUT, 'data', l), { recursive: true, force: true });
  rmSync(path.join(OUT, 'icons', 'icon-source.png'), { force: true });
  for (const l of readdirSync(path.join(OUT, 'data'))) {
    for (const f of readdirSync(path.join(OUT, 'data', l))) {
      const p = path.join(OUT, 'data', l, f);
      if (f.endsWith('.json')) writeFileSync(p, JSON.stringify(JSON.parse(readFileSync(p, 'utf8'))));
    }
  }
  const swPfad = path.join(OUT, 'sw.js');
  const sw = readFileSync(swPfad, 'utf8').split('\n')
    .filter((z) => { const m = z.match(/^\s*'\.\/(.+)',\s*$/); return !m || existsSync(path.join(OUT, m[1])); });
  writeFileSync(swPfad, sw.join('\n'));
}

// ⚠ Ohne .nojekyll ignoriert GitHub Pages alle Ordner, die mit _ beginnen, und
// verarbeitet die Seite durch Jekyll. Beides will hier niemand.
if (!WELLAPPS) writeFileSync(path.join(OUT, '.nojekyll'), '');

// Gegenprobe: Nichts Privates darf mitgekommen sein. Signiermaterial, native
// Projekte und Uebersetzungs-Zwischenstaende bleiben im privaten Repository.
const VERBOTEN = ['ios', 'android', 'fastlane', 'i18n', 'node_modules', '.github'];
for (const v of VERBOTEN) {
  if (existsSync(path.join(OUT, v))) {
    console.error(`FEHLER: ${v}/ ist in web/ gelandet. Das gehoert nicht auf eine oeffentliche Seite.`);
    process.exit(1);
  }
}

const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
console.log(`${WELLAPPS ? 'wg' : 'web'}/ erstellt (Version ${pkg.version}) — ${DATEIEN.length} Seiten, ${ORDNER.length} Ordner.`);
