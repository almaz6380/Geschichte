"""Bereitet die Gemini-Bilder für Weltgeschichte 1.6 auf.

    python3 -I tools/epochen-bilder.py

Rohbilder liegen in tools/vorlagen/epochen/NN.(jpg|jpeg|png|webp):
00 = Startbild, 01–25 = Epochen in der Reihenfolge von data/de/epochs.json (Feld order).
Ergebnis: images/start.webp und images/epochen/<id>.webp (3:2, 1200 × 800, WebP).
Danach trägt das Skript die vorhandenen Bilder in js/images.js und in sw.js (PRECACHE) ein:
Nur wirklich vorhandene Dateien, sonst schlüge die Installation des Service Workers fehl.
"""
import json
import pathlib
import re

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
ROH = ROOT / 'tools' / 'vorlagen' / 'epochen'
ZIEL = ROOT / 'images'
BREITE, HOEHE = 1200, 800


def roh(nr):
    for ext in ('jpg', 'jpeg', 'png', 'webp'):
        f = ROH / f'{nr:02d}.{ext}'
        if f.exists():
            return f
    return None


def zuschneiden(bild):
    """Mittig auf 3:2 zuschneiden, dann auf 1200 × 800 verkleinern."""
    bild = bild.convert('RGB')
    w, h = bild.size
    if w / h > 1.5:
        nw = round(h * 1.5)
        x = (w - nw) // 2
        bild = bild.crop((x, 0, x + nw, h))
    else:
        nh = round(w / 1.5)
        y = (h - nh) // 2
        bild = bild.crop((0, y, w, y + nh))
    return bild.resize((BREITE, HOEHE), Image.LANCZOS)


def main():
    epochen = sorted(json.loads((ROOT / 'data/de/epochs.json').read_text('utf8')), key=lambda e: e['order'])
    (ZIEL / 'epochen').mkdir(parents=True, exist_ok=True)
    start = roh(0)
    if start:
        zuschneiden(Image.open(start)).save(ZIEL / 'start.webp', 'WEBP', quality=80, method=6)
        print('Startbild:', start.name)
    vorhanden = []
    for i, e in enumerate(epochen, 1):
        f = roh(i)
        if not f:
            continue
        zuschneiden(Image.open(f)).save(ZIEL / 'epochen' / f'{e["id"]}.webp', 'WEBP', quality=78, method=6)
        vorhanden.append(e['id'])
        print(f'{i:02d} → {e["id"]}')

    # js/images.js
    p = ROOT / 'js' / 'images.js'
    s = p.read_text('utf8')
    s = re.sub(r'export const EPOCH_IMAGES = new Set\(\[.*?\]\);',
               'export const EPOCH_IMAGES = new Set([' + ', '.join(f"'{x}'" for x in vorhanden) + ']);', s, flags=re.S)
    s = re.sub(r'export const HAS_START_IMAGE = (true|false);',
               f'export const HAS_START_IMAGE = {"true" if (ZIEL / "start.webp").exists() else "false"};', s)
    p.write_text(s, 'utf8')

    # sw.js: Bilder vorab speichern (Block zwischen den Markern wird jedes Mal neu geschrieben)
    p = ROOT / 'sw.js'
    s = p.read_text('utf8')
    eintraege = (["  './images/start.webp',"] if (ZIEL / 'start.webp').exists() else []) + \
        [f"  './images/epochen/{x}.webp'," for x in vorhanden]
    block = '  // BILDER-START (tools/epochen-bilder.py)\n' + ''.join(e + '\n' for e in eintraege) + '  // BILDER-END\n'
    if '// BILDER-START' in s:
        s = re.sub(r'  // BILDER-START.*?// BILDER-END\n', block, s, flags=re.S)
    else:
        s = s.replace("  './js/images.js',\n", "  './js/images.js',\n" + block, 1)
    p.write_text(s, 'utf8')
    print(f'{len(vorhanden)} Epochenbilder eingetragen. VERSION in sw.js erhöhen!')


if __name__ == '__main__':
    main()
