import { useTranslation } from "react-i18next"
import { LANGUAGES, changeLanguage } from "../i18n"

// RO | RU in the header. Each button is labelled in its own language, so
// someone who doesn't read the current one still recognizes theirs.
export const LanguageSwitch = () => {
  const { i18n } = useTranslation()

  return (
    <div role="group" aria-label="Limba / Язык" className="inline-flex rounded-full border bg-white p-0.5 text-xs font-semibold">
      {LANGUAGES.map((language) => {
        const active = i18n.language === language.code
        return (
          <button
            key={language.code}
            type="button"
            lang={language.code}
            aria-label={language.name}
            aria-pressed={active}
            title={language.name}
            onClick={() => changeLanguage(language.code)}
            className={`h-8 min-w-[2.5rem] rounded-full px-2.5 transition-colors ${
              active
                ? "bg-[hsl(var(--primary))] text-white"
                : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--primary))]"
            }`}
          >
            {language.short}
          </button>
        )
      })}
    </div>
  )
}

// Phones: one button that switches to the other language ("RU" while the
// page is in Romanian, "RO" while it's in Russian)
export const LanguageToggle = () => {
  const { i18n } = useTranslation()
  const other = LANGUAGES.find((language) => language.code !== i18n.language) || LANGUAGES[0]

  return (
    <button
      type="button"
      lang={other.code}
      aria-label={other.name}
      title={other.name}
      onClick={() => changeLanguage(other.code)}
      className="h-11 min-w-[2.75rem] rounded-full px-2 text-sm font-semibold text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--primary))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]"
    >
      {other.short}
    </button>
  )
}
