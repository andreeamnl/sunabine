// The website's languages: Romanian (default) and Russian.
//
// The Romanian text stays in the components and is itself the key:
// t("Caută") shows "Caută" in Romanian and the entry for "Caută" in ru.js in
// Russian. Text that changes with a number ("1 artist", "5 artiști") uses a
// named key ("count.artists") with one entry per grammatical form, in both
// ro.js and ru.js. `npm run lint` fails if any text is missing from ru.js.
import i18n from "i18next"
import { initReactI18next } from "react-i18next"
// Full file names: scripts/seo-files.mjs runs this in Node (via utils/labels.js)
import ro from "./ro.js"
import ru from "./ru.js"

export const LANGUAGES = [
  { code: "ro", short: "RO", name: "Română" },
  { code: "ru", short: "RU", name: "Русский" },
]

const STORAGE_KEY = "lang"
const isSupported = (code) => LANGUAGES.some((language) => language.code === code)

// The visitor's own choice if they made one; otherwise Russian when the
// browser's first language is Russian; otherwise Romanian
function startingLanguage() {
  // Outside a browser (the build's scripts/seo-files.mjs): Romanian
  if (typeof window === "undefined") return "ro"
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isSupported(saved)) return saved
  } catch {
    // Storage blocked (private mode): fall back to the browser's language
  }
  const first = (navigator.languages?.[0] || navigator.language || "").toLowerCase()
  return first.startsWith("ru") ? "ru" : "ro"
}

i18n.use(initReactI18next).init({
  resources: { ro: { translation: ro }, ru: { translation: ru } },
  lng: startingLanguage(),
  fallbackLng: "ro",
  supportedLngs: LANGUAGES.map((language) => language.code),
  // Ready before the first render, so the page never flashes the other language
  initAsync: false,
  // Keys are Romanian sentences, which contain "." and ":"
  keySeparator: false,
  nsSeparator: false,
  // React escapes text already
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
})

if (typeof document !== "undefined") document.documentElement.lang = i18n.language

// Switching language: tell the browser (screen readers, hyphenation) and
// remember the choice for the next visit
export function changeLanguage(code) {
  if (!isSupported(code)) return
  i18n.changeLanguage(code)
  document.documentElement.lang = code
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // Not remembered; the switch still works for this visit
  }
}

// Marks Romanian text defined outside a component (lists of labels, for
// example) as needing a Russian entry; it's translated where it's shown,
// with t(). The lint check finds these like it finds t("…").
export const tKey = (text) => text

// The locale for dates and numbers in the current language
export const locale = () => (i18n.language === "ru" ? "ru-RU" : "ro-RO")

export default i18n
