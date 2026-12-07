export const APP_VERSION = '1.5.3';
// Öffentliche Web-Version; Links aus den nativen Apps (z. B. Duelle) zeigen hierhin.
export const WEB_URL = 'https://almaz6380.github.io/Geschichte/';
// Auf dem Spieleportal WELLapps (g4.wellapps.app, CSP ohne fremde Server) läuft die Web-Fassung im iframe.
// Dort gibt es kein Duell per Link (Links führen auf GitHub Pages, das auf WELLapps umleitet).
export const AUF_WELLAPPS = typeof location !== 'undefined' && /(^|\.)wellapps\.app$/.test(location.hostname);
export const WELLAPPS_URL = 'https://wellapps.app/spiel/4';
