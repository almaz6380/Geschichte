# Auftrag: neue Quizfragen für „Weltgeschichte“ (Version 1.6)

Arbeitsverzeichnis: /home/user/Geschichte. Schreibe NUR in `tools/neu-fragen/<epochId>.json`, ändere sonst nichts, committe nichts.

Für jede dir zugeteilte Epoche schreibst du **genau 28 neue Multiple-Choice-Fragen**, jede auf Deutsch UND Englisch.

## Vorgehen je Epoche
1. Lies die vorhandenen Fragen der Epoche: `node -e "const q=require('./data/de/quiz.json').filter(x=>x.epochId==='EPOCHE');for(const x of q)console.log(x.question,'=>',x.choices[x.answer])"`
   Neue Fragen dürfen KEINE dieser Fragen wiederholen oder dasselbe Faktum noch einmal abfragen.
2. Lies als Wissensgrundlage die Epoche und ihre Ereignisse/Personen: `data/de/epochs.json`, `data/de/events.json`
   (Feld `epochId`), `data/de/persons.json`. Bevorzuge Fakten, die dort stehen. Darüber hinaus nur gesichertes
   Lehrbuchwissen; bei jedem Zweifel an einer Jahreszahl, einem Namen oder einer Zuordnung: Frage weglassen und eine andere stellen.
3. Schwierigkeit: 9 Fragen `difficulty: 1` (leicht), 10 Fragen `difficulty: 2`, 9 Fragen `difficulty: 3` (schwer).
4. Vier Antwortmöglichkeiten, genau eine richtig, die falschen plausibel (gleiche Kategorie: Jahr/Jahr, Person/Person, Ort/Ort),
   alle vier verschieden. Die richtige Antwort steht nicht immer an derselben Stelle (Index `answer` 0–3 gut verteilt).
5. Erklärung: ein kurzer Satz (höchstens ~160 Zeichen), der die Lösung begründet.
6. Sachlich, neutral, für Lernende ab 12 Jahren. Kein Spott, keine Wertung religiöser oder politischer Gruppen.
   Bei Krieg, Völkermord und Holocaust: würdevoll, keine grausamen Details.

## Dateiformat `tools/neu-fragen/<epochId>.json`
Ein JSON-Array mit 28 Einträgen, IDs fortlaufend ab 53 (zweistellig): `q-<epochId>-53` … `q-<epochId>-80`.
```json
[
  {
    "id": "q-rom-53",
    "epochId": "rom",
    "difficulty": 1,
    "answer": 2,
    "de": { "question": "…?", "choices": ["…","…","…","…"], "explanation": "…" },
    "en": { "question": "…?", "choices": ["…","…","…","…"], "explanation": "…" }
  }
]
```
`answer` gilt für beide Sprachen (dieselbe Reihenfolge der Antworten in de und en). Deutsch mit korrekten Umlauten (ä ö ü ß),
Englisch natürlich (amerikanische Schreibung). Jahreszahlen: Deutsch „v. Chr.“/„n. Chr.“, Englisch „BC“/„AD“ bzw. „BCE“ einheitlich wie in `data/en/quiz.json`.

## Prüfen
`node tools/neu-fragen/pruefen.mjs <epochId>` muss „OK“ melden. Fehler beheben.

Am Ende knapp melden, welche Epochen fertig sind (und Fragen, bei denen du unsicher warst und die du deshalb ersetzt hast).
