import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { usePerformerStore } from "../store/performerStore"
import PerformerCard from "../components/PerformerCard"
import DateInput from "../components/DateInput"
import { countUpcomingDates, todayString } from "../utils/availability"
import { cityOptions, genreOptions, isFreeOn } from "../utils/performers"
import { normalizeText } from "../utils/text"
import { genreLabel } from "../utils/labels"
import { usePageMeta } from "../hooks/usePageMeta"
import { locale } from "../i18n"

// Filters live in the URL (?q=&gen=&oras=&data=), so the homepage search can
// link here and any search can be bookmarked or shared
const FILTER_KEYS = ["q", "gen", "oras", "data"]

const formatLongDate = (isoDate) =>
  new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${isoDate}T12:00:00`),
  )

const BrowsePerformers = () => {
  const { t } = useTranslation()
  const { performers, fetchPerformers, isLoading } = usePerformerStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFiltersOnMobile, setShowFiltersOnMobile] = useState(false)

  useEffect(() => {
    fetchPerformers()
  }, [fetchPerformers])

  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ""]))
  usePageMeta({
    title: filters.gen
      ? t("Artiști {{genre}} pentru evenimente", { genre: genreLabel(filters.gen) })
      : t("Artiști pentru evenimente"),
    description: t(
      "Muzicieni, trupe și DJ din Moldova pentru nunți, petreceri și evenimente de firmă. Alege după gen, oraș și data evenimentului și vezi cine e liber.",
    ),
    path: "/browse",
  })
  const activeFilterCount = FILTER_KEYS.filter((key) => filters[key]).length

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => setSearchParams({}, { replace: true })

  // Comparisons ignore letter case and diacritics, so "chisinau" matches "Chișinău"
  const search = normalizeText(filters.q)
  const results = performers
    .filter((performer) => {
      if (filters.gen && performer.genre !== filters.gen) return false
      if (filters.oras && normalizeText(performer.location) !== filters.oras) return false
      if (filters.data && !isFreeOn(performer, filters.data)) return false
      if (search && !normalizeText(performer.name).includes(search) && !normalizeText(performer.bio).includes(search))
        return false
      return true
    })
    // Performers you can book right now first, then alphabetically
    .sort((a, b) => {
      const aBookable = countUpcomingDates(a.availability) > 0
      const bBookable = countUpcomingDates(b.availability) > 0
      if (aBookable !== bBookable) return aBookable ? -1 : 1
      return a.name.localeCompare(b.name, "ro")
    })

  const fieldLabel = "mb-1 block text-sm font-medium"

  return (
    <div className="page-container py-10 sm:py-12">
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("Artiști")}</h1>
        <p className="mt-2 text-[hsl(var(--muted-foreground))]">
          {t("Muzicieni, trupe și DJ pentru nunți, petreceri și evenimente de firmă.")}
        </p>
      </header>

      {/* On phones the filters fold away behind a button */}
      <button
        type="button"
        onClick={() => setShowFiltersOnMobile((open) => !open)}
        className="btn-outline mb-4 h-11 md:hidden"
        aria-expanded={showFiltersOnMobile}
        aria-controls="filters"
      >
        {t("Filtre")}{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
      </button>

      <form
        id="filters"
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className={`${showFiltersOnMobile ? "grid" : "hidden"} mb-8 grid-cols-1 gap-4 rounded-[var(--radius)] border bg-[hsl(var(--muted))] p-4 md:grid md:grid-cols-4`}
      >
        <div>
          <label htmlFor="filter-q" className={fieldLabel}>
            {t("Caută")}
          </label>
          <input
            id="filter-q"
            type="search"
            value={filters.q}
            onChange={(e) => setFilter("q", e.target.value)}
            placeholder={t("Nume sau descriere")}
            className="input bg-white"
          />
        </div>
        <div>
          <label htmlFor="filter-gen" className={fieldLabel}>
            {t("Gen")}
          </label>
          <select id="filter-gen" value={filters.gen} onChange={(e) => setFilter("gen", e.target.value)} className="input bg-white">
            <option value="">{t("Orice gen")}</option>
            {genreOptions(performers).map((genre) => (
              <option key={genre} value={genre}>
                {genreLabel(genre)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-oras" className={fieldLabel}>
            {t("Oraș")}
          </label>
          <select id="filter-oras" value={filters.oras} onChange={(e) => setFilter("oras", e.target.value)} className="input bg-white">
            <option value="">{t("Orice oraș")}</option>
            {cityOptions(performers).map((city) => (
              <option key={city.value} value={city.value}>
                {city.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-data" className={fieldLabel}>
            {t("Liber pe data")}
          </label>
          <DateInput
            id="filter-data"
            min={todayString()}
            value={filters.data}
            onChange={(e) => setFilter("data", e.target.value)}
            className="bg-white"
          />
        </div>
      </form>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2" aria-live="polite">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          {isLoading && performers.length === 0
            ? t("Se încarcă artiștii…")
            : filters.data
              ? t("count.artistsFreeOn", { count: results.length, date: formatLongDate(filters.data) })
              : t("count.artists", { count: results.length })}
        </p>
        {activeFilterCount > 0 && (
          <button type="button" onClick={clearFilters} className="min-h-[44px] px-2 text-sm font-medium text-[hsl(var(--primary))]">
            {t("Șterge filtrele")}
          </button>
        )}
      </div>

      {isLoading && performers.length === 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="overflow-hidden rounded-[var(--radius)] border">
              <div className="aspect-[4/3] animate-pulse bg-[hsl(var(--muted))]" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-2/3 animate-pulse rounded bg-[hsl(var(--muted))]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[hsl(var(--muted))]" />
              </div>
            </div>
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((performer) => (
            <PerformerCard key={performer._id} performer={performer} />
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius)] border border-dashed px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">{t("Niciun artist nu corespunde căutării")}</h2>
          <p className="mt-2 text-[hsl(var(--muted-foreground))]">
            {filters.data
              ? t("Încearcă altă dată sau renunță la unul dintre filtre.")
              : t("Încearcă alt gen sau alt oraș, ori șterge filtrele.")}
          </p>
          <button type="button" onClick={clearFilters} className="btn-outline mt-6 h-11">
            {t("Șterge filtrele")}
          </button>
        </div>
      )}
    </div>
  )
}

export default BrowsePerformers
