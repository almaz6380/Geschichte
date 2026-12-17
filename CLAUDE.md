# Weltgeschichte (Repo „Geschichte“)

Lern-App zur Weltgeschichte: statische PWA (ES-Module, Hash-Router, kein Build-Schritt,
kein Backend) plus Capacitor 8 für Android und iOS. App-ID `de.almaz.weltgeschichte`.
Sprache im Projekt und mit dem Nutzer: **Deutsch**. Überblick über Inhalte und Modi: `README.md`.

## Befehle

- `npm start` — lokaler Server (http://localhost:8080)
- `npm run validate` — Daten prüfen (`data/<sprache>/*.json`, gleiche IDs in allen Sprachen)
- `npm test` — node:test (Daten, Quiz, Spielmodi, Versionsgleichheit)
- `npm run smoke` — Playwright-Durchlauf aller Routen auf DE und EN

## Architektur (kurz)

- `js/app.js` Router, `js/views/*` Bildschirme, `js/store.js` localStorage (Präfix `wg.`),
  `js/strings/<sprache>.js` Texte, `sw.js` Precache — **bei neuen Dateien `PRECACHE` ergänzen und
  `VERSION` erhöhen**.
- Spiellogik ohne DOM: `js/quiz.js`, `duel.js` (Duell per Link, Seed + Antworten im Link, kein
  Server), `hotseat.js`, `games.js`, `daily.js`, `cards.js` (Leitner); Teilen über `js/share.js`
  (`@capacitor/share` nativ). Links zeigen immer auf `WEB_URL` aus `js/version.js`.
- Werbung: `js/ads.js` (AdMob über `window.Capacitor.Plugins.AdMob`, AdSense im Web), Regeln und
  Einrichtung in `docs/WERBUNG.md`. `USE_TEST_ADS` erst auf `false`, wenn echte IDs in `js/ads.js`,
  `AndroidManifest.xml` und `Info.plist` stehen (`test/ads.test.mjs` prüft das).
- Inhalte: 25 Epochen, 1.300 Quizfragen (≥ 50 je Epoche, Tests erzwingen das).

## „Mehr von WellApps“ (Querverweise auf die anderen eigenen Apps)

- Bereich in der Ansicht „Mehr“ (`js/views/more.js`), zwischen „Einstellungen“ und „Über die App“.
  Nie im Quiz, in Spielen oder Dialogen.
- Tabelle mit Namen und Store-IDs: `js/wellapps.js` (eigene App `OWN_APP` wird ausgeblendet).
  Symbole offline unter `icons/apps/<id>.webp`, Kurzzeilen `wellapps.sub.<id>` in allen 15 Sprachdateien.
- Link: iOS (App oder iPhone/iPad-Browser) → App Store, sonst Google Play; `target="_blank"` wie die
  Rechtslinks, öffnet in der nativen App außerhalb der WebView. Kein Tracking, kein Plugin.
- Neue App: Zeile in `js/wellapps.js`, Symbol (144×144 WebP), `PRECACHE` + `VERSION` in `sw.js`,
  Kurzzeile in allen Sprachen. **Die Liste wird in allen sieben Apps gleich gepflegt.**
- Erster Eintrag in jeder App: „WELLapps“ (Web-Spieleportal), optionales Feld `url` statt Store-Link
  (`https://wellapps.app/` für iOS und Android), Symbol `icons/apps/wellapps.webp`.

## Version

Steht an vier Stellen und muss gleich sein (`test/app.test.mjs` prüft das): `package.json`,
`js/version.js`, iOS `MARKETING_VERSION` (pbxproj, 2×), `android/app/build.gradle` `versionName`.
Build-Nummern **nicht** von Hand setzen: Android `versionCode` und iOS-Build kommen aus der
Laufnummer des jeweiligen Workflows.

## Veröffentlichen

**Daueranweisung des Nutzers:** Nach jeder App-Änderung baut und veröffentlicht Claude selbst
(Android mit Upload, iOS bauen und einreichen) und meldet das Ergebnis. Anleitungen für Dinge,
die der Nutzer selbst tun muss, immer konkret Schritt für Schritt.

| Ziel | Wie |
|---|---|
| Web | `pages.yml` bei jedem Push auf `main` → https://almaz6380.github.io/Geschichte |
| Android | Workflow `android.yml` (workflow_dispatch): baut, signiert, lädt per `scripts/play-upload.py` zu Google Play (Standard: production, an alle). Eingaben `track`, `rollout`, `notes` (de-DE, ≤ 500 Zeichen), `version_code` (nur falls Play eine höhere Zahl verlangt). |
| iOS bauen | Workflow `ios.yml` (macos, fastlane): Archiv → App Store Connect/TestFlight. |
| iOS einreichen | Workflow `ios-submit.yml` + `scripts/asc-submit.py`: zuerst `nur_status`, dann `version` + `submit=true`. Nimmt den neuesten VALID-Build der Version, legt die Version an, setzt „Was ist neu“ aus `store/whatsnew-<version>.json`, weist den Build zu, reicht ein. Build muss erst von Apple verarbeitet sein (10–30 min nach dem Upload). |

**Web → WELLapps (seit 07.12.2026, Wunsch des Besitzers):** Die Startseite auf `almaz6380.github.io/Geschichte/`
leitet per JS (`index.html`, ganz oben im `<head>`) auf `https://wellapps.app/spiel/4` um, nur bei genau diesem
Hostnamen und nie nativ (`data-native`/Capacitor). `build-web.mjs` ergänzt nur in `web/` einen `<noscript>`-Refresh.
Rechtsseiten (`*.html`) bleiben erreichbar. `sw.js` holt die App-Shell zuerst aus dem Netz und lädt beim Aktivieren
offene Fenster neu. Duell-Links (`WEB_URL`) landen dadurch auch auf WELLapps.

**WELLapps-Fassung (Spiel 4, `g4.wellapps.app`, CSP ohne fremde Server):** bauen mit `node scripts/build-web.mjs --wellapps`
→ `wg/` (ohne `<noscript>`-Umleitung, JSON verkleinert, ohne `icons/icon-source.png`, ohne Daten der Sprachen in
`NICHT_AUF_WELLAPPS` in `js/i18n.js` – derzeit `ru`, weil die Plattform höchstens 30 MB je Spiel nimmt). Laufzeit-Schalter
`AUF_WELLAPPS` (`js/version.js`): kein Duell per Link (Karte im Quiz und Knopf auf der Startseite weg, `#/duell` zeigt das
Duell an einem Gerät), keine Installationshinweise, Teilen-Link der Tageschallenge = `https://wellapps.app/spiel/4`.
Hochladen über `brainstorm/plattform/tools/einstellen.mjs` mit `UPDATE=4` (Josef gibt frei).

Secrets (nur in GitHub, nie in den Chat): `PLAY_SERVICE_ACCOUNT_JSON` (Dienstkonto
`play-upload@wellbooked-501311…`, dasselbe wie bei mahjong-app), Upload-Keystore-Secrets,
`APPSTORE_KEY_ID`/`APPSTORE_ISSUER_ID`/`APPSTORE_PRIVATE_KEY`/`APPLE_TEAM_ID`.
App-Store-Connect-App-ID: 6811862606. Store-Texte: `docs/store-texte.md`, Einrichtung: `docs/APP-STORES.md`.

Bei neuer Version: Versionshinweise in `docs/store-texte.md` und `store/whatsnew-<version>.json`
(de-DE, en-US) anlegen und die Standard-`notes` in `android.yml` anpassen.

## Release-Stand

- **1.6.0 (vorbereitet 16./17.12.2026, Zweig `claude/zealous-planck-ix3dj2`, noch NICHT veröffentlicht):** Josefs Wahl:
  neues Aussehen mit Bildern, Fortschritt zum Sammeln, Spiel „Wahr oder falsch“, mehr Quizfragen, App teilen = 24 h ohne Werbung.
  - **Startseite** (`js/views/home.js`): großes Bild (`.home-hero`, Klasse `.hero` ist der Epochen-Kopf!) mit „Zeitreise starten“,
    Rangkarte, Tägliche Challenge, Zufallsereignis, Epochen als waagrechte Bildkarten (`epochCard` in `js/ui.js`).
    Themen/Regionen nur noch unter „Mehr“.
  - **Bilder:** Gemini-Aufträge in `tools/vorlagen/epochen/PROMPTS.md` (00 = Startbild, 01–25 = Epochen). Rohbilder dort als
    `NN.jpg` ablegen, dann `python3 -I tools/epochen-bilder.py` (3:2, 1200×800 WebP nach `images/`, trägt die vorhandenen
    in `js/images.js` und in `sw.js` zwischen `BILDER-START/END` ein) und `VERSION` in `sw.js` erhöhen.
    Ohne Bild zeigt die App die Epochenfarbe. `images/` geht in Web- und App-Paket (`build-web.mjs`, `build-www.mjs`).
  - **Fortschritt** (`js/progress.js`, DOM-frei; Ansicht `js/views/achievements.js`, Route `#/erfolge`): Sterne je Epoche aus dem
    besten Quiz (50/80/100 %), 7 Ränge nach Gesamtsternen (max. 75), 14 Erfolge, alles aus vorhandenen Spielständen abgeleitet.
    Gemeldet wird nach jeder Runde über `onRoundFinished` (ads.js) → `checkAchievements`; beim allerersten Mal still (`ach.seen`).
  - **Wahr oder falsch** (`tfStatement` in `js/games.js`, Ansicht in `js/views/games.js`, Route `#/spiel/wahr-falsch`, Bestwert `tf`):
    Aussagen werden aus den Daten gebaut (Jahr, Reihenfolge, Person↔Epoche). Falsche Epoche nur, wenn sie zeitlich mind. 50 Jahre
    neben dem Leben liegt (Epochen überlappen sich).
  - **Quiz:** 700 neue Fragen (`tools/neu-fragen/`, Prüfen `pruefen.mjs`, Einbauen `einbauen.mjs`), jetzt 2.000 = 80 je Epoche,
    in allen 15 Sprachen (Blöcke `translate/src/quiz.600–617.json`). ⚠ Kalter Krieg hatte schon die Nummern 53/54 → neue ab 55.
  - **App teilen** (Ansicht „Mehr“, nur in den Store-Apps): einmal am Ortstag 24 h ohne Werbung (`adFreeUntil`, `shareDay` in
    `store.js`); in der Zeit kein Banner, kein Vollbild, 50:50-Joker ohne Video. Link `get.html` (iPhone → App Store, Android → Play,
    sonst WELLapps).
  - **Mehr von WellApps:** + Batak, Chess University, Worm Attack, LoonPop, Calcumeter, Tagebuch (ohne iOS-ID, auf Apple ausgeblendet).
  - Versionshinweise `store/whatsnew-1.6.0.json`, Store-Beschreibungen nennen 2.000 Fragen und die neuen Funktionen.
  - Geprüft: `npm test` (59), `npm run validate`, Smoke-Test DE + EN. Am Gerät ungetestet. Fehlt noch: Josefs 26 Bilder.

- **1.5.3 neu eingereicht (01.12.2026, nur iOS):** Apple hat Build 31 am 01.12. abgelehnt. (1) 5.1.1(iv): Der DSGVO-Dialog
  (UMP) bat nach abgelehnter Tracking-Abfrage noch einmal um Einwilligung. Jetzt wartet `js/ads.js` auf iOS zuerst auf die
  ATT-Antwort und zeigt den UMP-Dialog nur nach „Erlauben“ (`consentFormAllowed`, Test in `test/ads.test.mjs`).
  (2) 2.1: China (Festland) verlangt eine Verlagslizenz → `asc-submit.py` nimmt `CHN` vor jeder Einreichung aus dem
  Vertrieb (`NICHT_ANGEBOTEN`), `asc-store.py --alle-laender` schaltet es nicht wieder ein. Hinweise für die Prüfung
  stehen in `store/review-notes.txt` (Eingabe `review_notes_file` in `ios-submit.yml`).
  iOS Build 32 (`ios.yml` Lauf 46648203202) **als 1.5.3 eingereicht**, dieselbe reviewSubmission
  `85bce108-7ae0-45b2-bec7-c13def678780` wiederverwendet. Android unverändert 1.5.2 (Änderung betrifft nur iOS).
  Apples Mail ITMS-90725 zu Build 32 ist nur ein Hinweis: ab April 2027 muss mit Xcode 27 / iOS-27-SDK gebaut werden.
  **Freigegeben 03.12.2026: 1.5.3 READY_FOR_SALE.** Dazu kam eine Mitteilung von Apple (Richtlinie 5.0): Die App wird
  dauerhaft aus dem China App Store entfernt (auch TestFlight in China), weil Bücher-/Zeitschrifteninhalte dort eine
  Lizenz brauchen. Gilt für alle Versionen und unabhängig von der Länderauswahl, also nichts zu tun.
- **1.5.3 (30.11.2026, nur iOS):** reines Store-Release. Die Website im App-Store-Eintrag stand noch auf der toten
  `geschichte-gilt.vercel.app`, deshalb fand Google die `app-ads.txt` nicht (AdMob „Einrichtung abschließen“ scheiterte).
  `scripts/asc-submit.py` setzt jetzt bei jeder Einreichung `marketingUrl` = `https://almaz6380.github.io/Geschichte/`
  (dort liegt `almaz6380.github.io/app-ads.txt`) und `supportUrl` = Impressum. Bei Apple hängen beide an der Version,
  ändern geht also nur mit einem Update. Android bleibt 1.5.2 (Play-Website stand schon auf `https://almaz6380.github.io`).
  iOS Build 31 (`ios.yml` Lauf 46407247408) **als 1.5.3 eingereicht**, reviewSubmission `85bce108-7ae0-45b2-bec7-c13def678780`.
- **1.5.2 (25.11.2026):** bringt „Mehr von WellApps“ (seit b5e1e69 nur im Web) in die Store-Apps.
  Versionshinweise `store/whatsnew-1.5.2.json` (15 Sprachen). Android **versionCode 20 in Produktion an alle**
  (`android.yml` Lauf 45676919372). ⚠ Der Lauf endet rot: Nach dem Commit des Releases bricht der
  Texte-Abgleich mit 400 an `listings/ar-SA` ab („language not supported“, Play führt Arabisch als `ar`).
  Das Release ist trotzdem draußen. Behoben: `PLAY_SPRACHE` in `scripts/play-upload.py` (ar-SA → ar). iOS Build 30 (`ios.yml` Lauf 45676925636) **als 1.5.2 eingereicht**, reviewSubmission `7a29fe9c-2152-4782-a53a-6f7b475f3282`.
- **1.5.1 (22.11.2026):** Bitte um Store-Bewertung (`js/review.js`,
  `@capacitor-community/in-app-review` 8.0.0): ab der 5. beendeten Runde, höchstens alle 90 Tage, nie im
  selben Moment wie eine Vollbildanzeige, nur nativ. Hängt an `roundFinished()` in `js/ads.js`.
  Versionshinweise `store/whatsnew-1.5.1.json` (15 Sprachen). Bauen: `android.yml` und `ios.yml`, dann
  `ios-submit.yml` (Standard-Notes zeigt schon auf 1.5.1).
  **Ausgeliefert 22.11.2026:** Android in Produktion an alle (`android.yml` Lauf 45055859551), iOS Build 29
  (`ios.yml` Lauf 45055862542) als 1.5.1 eingereicht, reviewSubmission `c6c85159-e28a-45a7-b367-5e6afb408f66`.
  Apple schickte zu Build 29 eine Warnmail („issues with a recent delivery … Although delivery was successful“), Build ist VALID.
- **1.5.0 (26.10.2026):** Arabisch als 15. Sprache, Ansicht von rechts nach links. `rtl: true` in `LANGS` setzt
  `<html dir="rtl">`; das CSS nutzt nur logische Eigenschaften (`margin-inline-start`, `inset-inline-end`,
  `text-align: start` …), Pfeil-Symbole werden per `[dir="rtl"] svg:has(> use[href="#i-arrow-…"])` gespiegelt.
  `test/app.test.mjs` verbietet `left`/`right` im CSS (Ausnahme `left: 50%` zum Zentrieren). Locale `ar-u-nu-latn`
  (westliche Ziffern wie im Inhalt; `ar-SA` gäbe arabisch-indische Ziffern). Pluralformen zero/one/two/few/many/other.
  Store-Sprache ar-SA (Apple und Play). Dazu Sachfehler korrigiert: Algerien stand im Afrikanischen Jahr 1960
  unter den „Siedlerkolonien im Süden“.
  Web live, Android **versionCode 18 in Produktion (an alle)**. iOS: 1.4.0 (Build 27) lag seit 23.10. ungeprüft
  in der Warteschlange und wurde zurückgezogen; **Build 28 als 1.5.0 eingereicht** (reviewSubmission `15f75fcd-…`),
  derselbe Versions-Datensatz umbenannt. iOS hat 1.4.0 damit nie bekommen, deshalb nennt
  `store/whatsnew-1.5.0-ios.json` alle sechs neuen Sprachen (Standard in `ios-submit.yml`).
  ⚠ `android.yml` mit `texte=true` bricht bei einer neuen Sprache am Ende ab (400 auf `listings/ar-SA`), weil der
  Play-Eintrag erst per `store-sprachen.yml` entsteht — das AAB ist dann trotzdem schon ausgerollt.
  Bei der nächsten neuen Sprache zuerst `store-sprachen.yml`, dann `android.yml`.
- **1.4.0 (23.10.2026):** 5 neue Sprachen – Koreanisch, Türkisch, Polnisch, Niederländisch, Indonesisch (jetzt 14).
  Oberfläche `js/strings/<sprache>.js` (Polnisch mit one/few/many/other), Inhalte über `translate/<sprache>/`,
  Store-Texte `translate/store-<sprache>.json` → `merge-store.py`, Screenshots `docs/screenshots/<sprache>/`.
  Android-Ressourcen für Indonesisch heißen `values-in` (alter Sprachcode). Sprachauswahl hat `max-width`,
  weil „Bahasa Indonesia“ sie sonst auf 360 px über den Rand schob. Arabisch (RTL) folgt getrennt.
  Web live, Android **versionCode 17 in Produktion (an alle)**, Store-Einträge in 14 Sprachen (Play + Apple),
  iOS **Build 27 eingereicht** (reviewSubmission `481c67b1-…`). 1.3.0 ist auf iOS freigegeben (READY_FOR_SALE).
- **1.3.0 (22.10.2026):** Fünf neue Epochen (Ozeanien und Pazifik, Byzanz, Südostasien, Wikinger und Nordeuropa,
  Russland und Osteuropa), dazu 5 Ereignisse + 2 Personen fürs Mittelalter; passende Bestandseinträge in die neuen
  Epochen verschoben. Jetzt 25 Epochen, 644 Ereignisse, 326 Personen, 200 Begriffe, 1.300 Fragen, alle 9 Sprachen
  (neue Übersetzungsblöcke `translate/src/*.5x.json`). Web live, Android **versionCode 16 in Produktion (an alle)**
  inkl. Store-Texte, iOS **Build 26 eingereicht** (reviewSubmission `f53b5d47-…`).
  Nächster Schritt laut Nutzer: neue Sprachen (ko, tr, pl, nl, id, ar – Arabisch braucht RTL-Umbau).
- **1.2.0 (19.10.2026):** 9 Sprachen, Werbung (Banner, Vollbild nach Runden, Video für den
  50:50-Joker), DSGVO-Einwilligung, iOS-Tracking-Abfrage, Datenschutzerklärung und Store-Texte angepasst.
  Web live. Android **versionCode 15 in Produktion (an alle)**, Versionshinweise in allen Sprachen.
  iOS Build 24 am 21.10. nach 2.1 abgelehnt (ATT-Dialog fehlte, siehe „Bekannt“), **Build 25 am 21.10. eingereicht und freigegeben** (Meldung des Nutzers am 22.10.). Store-Einträge in 9 Sprachen
  (Workflow `store-sprachen.yml`), Standardsprache **en-US** bei Play und Apple, Apple alle 175 Länder.
  Offen (optional): AdSense im Web (`docs/WERBUNG.md` Abschnitt 6).
  **WellApps-Intro** (19.10.2026): ~3,4 s beim Start der Store-Apps (im Browser mit `?intro`), Bild
  `brand/wellapps-intro.jpg` (768×1376, nicht zuschneiden – der SVG-Pfad des W passt nur dazu), CSS/Skript
  inline in `index.html` (Klasse `wa-intro`, weil `.intro` schon belegt ist). Nativer Splash dafür nur noch
  dunkel `#020814` ohne Logo (iOS `Splash.imageset`, Android `drawable*/splash.png`, `capacitor.config.json`).
- **1.1.1 (11.10.2026):** Startsprache = Gerätesprache. 1.1.0 vor der Freigabe zurückgezogen
  (neu: `ios-submit.yml` Eingabe `zurueckziehen`). Android versionCode 12 in Produktion (an alle),
  iOS Build 21 eingereicht (reviewSubmission `2d556df3-…`). iOS hat 1.1.0 damit nie bekommen.
- **1.1.0 (11.10.2026):** Duelle, neue Spielmodi, 6 neue Epochen, 1.040 Fragen.
  Web live. Android versionCode 11 in Produktion (an alle), Prüfung bei Google.
  iOS Build 20 eingereicht (reviewSubmission `2c1c9dc5-…`), Veröffentlichung automatisch nach Freigabe.
- 1.0 / 1.0.0: iOS und Android (versionCode 8) live.

## Bekannt

- **iOS-Tracking-Abfrage (ATT):** Die App nutzt UIScene (`SceneDelegate.swift`). Damit kommt
  `applicationDidBecomeActive` im AppDelegate **nie** an — ausgelöst wird `planeTrackingAbfrage()` aus
  `sceneDidBecomeActive`. Build 24 (1.2.0) hing nur am AppDelegate und wurde am 21.10.2026 nach 2.1
  abgelehnt („unable to locate the App Tracking Transparency permission request“).

- Startsprache (seit 11.10.2026): gespeicherte Wahl, sonst Gerätesprache (de/en), sonst
  **Englisch** (`detectLang` in `js/i18n.js`). `DEFAULT_LANG` bleibt `de` — es ist die
  Textquelle und der Rückfall für fehlende Schlüssel, nicht die Startsprache.

- Die Vercel-Integration wurde am 11.10.2026 deinstalliert. Der alte rote Status
  „Vercel – Account is blocked“ an früheren Commits ist bedeutungslos.
- **15 Sprachen** (seit 1.5.0): de, en, fr, es, it, pt (pt-BR), ru, ja, zh (Kurzzeichen), ko, tr, pl, nl, id, ar (RTL). Inhalte wurden aus
  `data/en` übersetzt: `translate/src` (Vorlage in Blöcken), `translate/<sprache>/` (Übersetzung),
  `node translate/check.mjs <sprache>` und `node translate/lint.mjs <sprache>` prüfen, dann
  `node scripts/i18n-apply.mjs <sprache> translate/<sprache>`. **Ändert sich ein deutscher/englischer Text,
  muss er in allen Sprachen nachgezogen werden** (Block neu extrahieren und übersetzen).
  Store-Texte je Sprache: `store/store-texte.json` (aus `translate/store-<sprache>.json` per
  `python3 translate/merge-store.py`, das auch App-Namen in iOS-`*.lproj` und Android-`values-*` schreibt).
  Pluralformen über `Intl.PluralRules` (Russisch: *.one/*.few/*.other, Arabisch alle sechs). Suche versteht Kyrillisch und CJK.
- Store-Sprachen, Screenshots je Sprache, Standardsprache en-US und alle Länder (Apple): Workflow
  `store-sprachen.yml` (`scripts/asc-store.py`, `scripts/play-upload.py --store-sprachen`). Bei Google Play
  lassen sich Länder nicht per API freischalten (Play Console → Produktion → Länder/Regionen).
