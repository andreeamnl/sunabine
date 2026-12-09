// Checks that every text the website shows has a Russian translation.
// Runs as part of `npm run lint` (and so on every GitHub check).
//
// It finds the Romanian texts in src/ – t("…"), i18n.t("…"), tKey("…") and
// <Trans i18nKey="…"> – and fails if one is missing from src/i18n/ru.js, if
// a translation lost a {{placeholder}} or <tag>, or if a count ("count.…")
// lacks one of its grammatical forms. Texts that are no longer used are
// listed too, but don't fail the check. A variant for one place only, e.g.
// t("Trimite o cerere", { context: "step" }), is "Trimite o cerere_step"
// in ru.js; without it, the plain translation is used.
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const src = path.join(root, "src")
const { default: ro } = await import(path.join(src, "i18n", "ro.js"))
const { default: ru } = await import(path.join(src, "i18n", "ru.js"))

// The grammatical forms each language needs for counts (zero is optional)
const FORMS = { ro: ["one", "few", "other"], ru: ["one", "few", "many", "other"] }

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) return entry.name === "i18n" ? [] : sourceFiles(full)
      return /\.(jsx?|mjs)$/.test(entry.name) ? [full] : []
    }),
  )
  return files.flat()
}

const KEY_PATTERNS = [
  /\b(?:t|tKey|i18n\.t)\(\s*"((?:[^"\\]|\\.)*)"/g,
  /\bi18nKey="((?:[^"\\]|\\.)*)"/g,
]

const used = new Map() // key → first file that uses it
for (const file of await sourceFiles(src)) {
  const code = await readFile(file, "utf8")
  for (const pattern of KEY_PATTERNS) {
    for (const match of code.matchAll(pattern)) {
      const key = JSON.parse(`"${match[1]}"`)
      if (!used.has(key)) used.set(key, path.relative(root, file))
    }
  }
}

const placeholders = (text) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}|<\/?(\w+)\s*\/?>/g)].map((m) => m[0].replace(/\s/g, "")).sort()
const problems = []

for (const [key, file] of used) {
  if (key.startsWith("count.")) {
    for (const [language, dictionary] of [["ro", ro], ["ru", ru]]) {
      for (const form of FORMS[language]) {
        if (!(`${key}_${form}` in dictionary)) problems.push(`${file}: "${key}" has no ${language} form "${form}" (${key}_${form})`)
      }
    }
    continue
  }
  if (!(key in ru)) {
    problems.push(`${file}: no Russian for "${key}"`)
    continue
  }
  if (placeholders(key).join() !== placeholders(ru[key]).join()) {
    problems.push(`${file}: the Russian for "${key}" doesn't keep its {{placeholders}} / <tags>`)
  }
}

// Plural forms ("_few") and context variants ("_step") belong to their base text
const isUsed = (key) => used.has(key) || used.has(key.replace(/_[a-z]+$/, ""))
const unused = [...Object.keys(ru), ...Object.keys(ro)].filter((key) => !isUsed(key))
// Translated through a variable in hooks/usePageMeta.js (the defaults from config/site.js)
const { DEFAULT_TITLE, DEFAULT_DESCRIPTION } = await readFile(path.join(src, "config", "site.js"), "utf8").then((code) =>
  Object.fromEntries([...code.matchAll(/export const (DEFAULT_\w+) =\s*"([^"]+)"/g)].map((m) => [m[1], m[2]])),
)
for (const key of [DEFAULT_TITLE, DEFAULT_DESCRIPTION]) {
  if (!(key in ru)) problems.push(`src/config/site.js: no Russian for "${key}"`)
}
const stale = unused.filter((key) => key !== DEFAULT_TITLE && key !== DEFAULT_DESCRIPTION)

if (stale.length) {
  console.log(`Not used anywhere (can be removed from src/i18n):\n  ${[...new Set(stale)].join("\n  ")}\n`)
}
if (problems.length) {
  console.error(`Translations: ${problems.length} problem(s)\n  ${problems.join("\n  ")}`)
  process.exit(1)
}
console.log(`Translations: all ${used.size} texts have Russian.`)
