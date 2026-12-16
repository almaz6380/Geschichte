# Auftrag: neue Oberflächentexte Weltgeschichte 1.6 in 13 Sprachen + Store-Texte

Arbeitsverzeichnis /home/user/Geschichte. Nichts committen.

## 1. Oberfläche
In `tools/neu-texte-1.6.json` stehen die neuen Schlüssel auf Deutsch (`de`) und Englisch (`en`).
Trage JEDEN dieser Schlüssel in jede der 13 Dateien `js/strings/<sprache>.js` ein
(ar, es, fr, id, it, ja, ko, nl, pl, pt, ru, tr, zh), direkt nach der Zeile `'share.app.thanks': …`.
- Platzhalter wie `{n}`, `{rank}`, `{year}`, `{first}`, `{epoch}`, `{s}`, `{name}`, `{total}` exakt übernehmen, nie übersetzen.
- Kurz und natürlich wie in einer guten App; Begriffe passend zu den vorhandenen Texten der Datei
  (z. B. wie dort „Quiz“, „Epoche“, „Tägliche Challenge“, „Zeitleiste sortieren“ heißen – mit grep nachsehen).
  Die Rangnamen (rank.*) sind Stufen vom Anfänger bis zum „Meister der Geschichte“.
- `tf.before` steht zwischen zwei Ereignisnamen: „A geschah vor B“ → nur das Verbindungsstück.
- Arabisch: von rechts nach links, aber Platzhalter unverändert.
Prüfen: `npm test` – der Test „Sprachen mit Inhalten haben vollständige Oberflächentexte“ und
„Platzhalter stimmen in allen Sprachen überein“ müssen grün sein.

## 2. Store-Texte (`store/store-texte.json`)
Für ALLE 15 Sprachen in der Beschreibung (`description`, auch `promo`/`short`, wo vorhanden) die Zahl der
Quizfragen von 1.300 auf 2.000 ändern (Schreibweise der Sprache beibehalten, z. B. „2.000“, „2,000“, „2 000“, „2000“).
Außerdem in jeder Beschreibung einen kurzen Absatz/Punkt ergänzen (passend zum vorhandenen Stil der Liste):
DE „Neu: Sterne und Ränge für jede Epoche, Erfolge zum Sammeln und das schnelle Spiel „Wahr oder falsch“.“
EN „New: stars and ranks for every era, achievements to collect and the quick game “True or false”.“
Grenzen einhalten (description ≤ 4000, promo ≤ 170, short ≤ 80). JSON muss gültig bleiben.

## 3. Versionshinweise `store/whatsnew-1.6.0.json`
Gleicher Aufbau wie `store/whatsnew-1.5.2.json` (gleiche Sprachschlüssel). Inhalt (je ≤ 400 Zeichen):
DE: „Neues Aussehen mit gemalten Bildern für jede Epoche. Sterne, Ränge und Erfolge zum Sammeln. Neues Spiel „Wahr oder falsch“: 60 Sekunden, so viele Aussagen wie möglich. 700 neue Quizfragen (jetzt 2.000). App teilen: einmal am Tag 24 Stunden ohne Werbung.“
EN: „A new look with painted pictures for every era. Stars, ranks and achievements to collect. New game “True or false”: 60 seconds, as many statements as you can. 700 new quiz questions (now 2,000). Share the app: once a day, 24 hours without ads.“
Keine Sternchen-Zeichen (★) in den Versionshinweisen verwenden (Apple lehnt sie ab).

Am Ende knapp melden, was erledigt ist und ob `npm test` grün ist.
