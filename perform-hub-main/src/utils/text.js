// Full path: scripts/seo-files.mjs imports this file in Node (always Romanian there)
import i18n, { tKey } from "../i18n/index.js"

// Lowercase without diacritics, for comparing and searching:
// "Chișinău", "Chisinau" and "chisinau" all become "chisinau"
export const normalizeText = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

// Correct spelling for common Moldovan cities, keyed by normalized name
// (their Russian names are in i18n/ru.js: "Chișinău" → "Кишинёв")
const CITY_NAMES = {
  chisinau: tKey("Chișinău"),
  balti: tKey("Bălți"),
  cahul: tKey("Cahul"),
  orhei: tKey("Orhei"),
  ungheni: tKey("Ungheni"),
  soroca: tKey("Soroca"),
  comrat: tKey("Comrat"),
  hincesti: tKey("Hîncești"),
  straseni: tKey("Strășeni"),
  edinet: tKey("Edineț"),
}

// How a location is shown: known cities with correct diacritics (or their
// Russian name), anything else with each word capitalized ("chisinau" →
// "Chișinău", "new york" → "New York")
export function formatLocation(location = "") {
  const key = normalizeText(location)
  if (!key) return ""
  if (CITY_NAMES[key]) return i18n.t(CITY_NAMES[key])
  return location
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toLocaleUpperCase("ro") + word.slice(1))
    .join(" ")
}

// Romanian count with the right noun form: 1 artist, 5 artiști, 20 de artiști
// (Romanian adds "de" from 20 upwards, except for numbers ending in 01–19)
export function countLabel(count, singular, plural) {
  if (count === 1) return `1 ${singular}`
  const lastTwoDigits = count % 100
  const needsDe = count >= 20 && !(lastTwoDigits >= 1 && lastTwoDigits <= 19)
  return `${count} ${needsDe ? "de " : ""}${plural}`
}
