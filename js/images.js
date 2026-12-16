// Gemalte Bilder (seit 1.6, aus Gemini von Josef, aufbereitet mit tools/epochen-bilder.py).
// Nur IDs, zu denen wirklich eine Datei existiert: Fehlt eine, zeigt die App die Epochenfarbe,
// und sw.js speichert nur vorhandene Dateien vorab (ein fehlendes Bild ließe die Installation scheitern).
export const EPOCH_IMAGES = new Set([]);
export const HAS_START_IMAGE = false;

export function epochImage(id) {
  return EPOCH_IMAGES.has(id) ? `./images/epochen/${id}.webp` : '';
}
export function startImage() {
  return HAS_START_IMAGE ? './images/start.webp' : '';
}
