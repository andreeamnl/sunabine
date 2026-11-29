// Lowercase without diacritics, for comparing and searching:
// "Chișinău", "Chisinau" and "chisinau" all become "chisinau"
export const normalizeText = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

// Correct spelling for common Moldovan cities, keyed by normalized name
const CITY_NAMES = {
  chisinau: "Chișinău",
  balti: "Bălți",
  cahul: "Cahul",
  orhei: "Orhei",
  ungheni: "Ungheni",
  soroca: "Soroca",
  comrat: "Comrat",
  hincesti: "Hîncești",
  straseni: "Strășeni",
  edinet: "Edineț",
}

// How a location is shown: known cities with correct diacritics, anything
// else with each word capitalized ("chisinau" → "Chișinău", "new york" → "New York")
export function formatLocation(location = "") {
  const key = normalizeText(location)
  if (!key) return ""
  if (CITY_NAMES[key]) return CITY_NAMES[key]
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
