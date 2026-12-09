import { useTranslation } from "react-i18next"
import { LEGAL_UPDATED, OPERATOR } from "../config/legal"
import { usePageMeta } from "../hooks/usePageMeta"

// Layout for the privacy policy and the terms: title, date, a table of
// contents linking to each numbered section, then the sections.
// The documents exist only in Romanian for now: in another language the page
// says so at the top and marks the text as Romanian (for screen readers).
const LegalPage = ({ title, description, path, intro, sections }) => {
  const { t, i18n } = useTranslation()
  const translated = i18n.language === "ro"
  usePageMeta({ title, description, path })
  return (
  <article lang={translated ? undefined : "ro"} className="page-container max-w-3xl py-10 sm:py-14">
    {!translated && (
      <p lang={i18n.language} className="mb-6 rounded-[var(--radius)] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {t("Acest document este disponibil deocamdată doar în limba română.")}
      </p>
    )}
    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
    <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">Ultima actualizare: {LEGAL_UPDATED}</p>
    {intro && <div className="legal-body mt-6 text-lg">{intro}</div>}

    <nav aria-label="Cuprins" className="mt-8 rounded-[var(--radius)] border bg-[hsl(var(--muted))] p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Cuprins</h2>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.title}</a>
          </li>
        ))}
      </ol>
    </nav>

    {sections.map((section, i) => (
      <section key={section.id} id={section.id} className="mt-10 scroll-mt-28">
        <h2 className="text-xl font-semibold tracking-tight">
          {i + 1}. {section.title}
        </h2>
        <div className="legal-body mt-3">{section.content}</div>
      </section>
    ))}
  </article>
  )
}

// A detail that hasn't been decided yet, highlighted so it can't be missed
export const Blank = ({ children }) => (
  <mark className="rounded bg-amber-100 px-1 font-medium text-amber-900">[de completat: {children}]</mark>
)

// One of the operator's details from src/config/legal.js, or a blank
export const OperatorDetail = ({ field, label }) => {
  const value = OPERATOR[field]
  if (!value) return <Blank>{label}</Blank>
  if (field === "email") return <a href={`mailto:${value}`}>{value}</a>
  return value
}

export default LegalPage
