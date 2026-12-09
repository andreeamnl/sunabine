import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { usePerformerStore } from "../store/performerStore"
import PerformerCard from "../components/PerformerCard"
import DateInput from "../components/DateInput"
import { todayString } from "../utils/availability"
import { cityChoices } from "../utils/performers"
import { genreLabel } from "../utils/labels"
import { apiErrorMessage } from "../utils/errors"
import { usePageMeta } from "../hooks/usePageMeta"
import i18n, { locale } from "../i18n"

// Filters live in the URL (?q=&gen=&oras=&data=&ordine=noi), so the homepage
// search can link here and any search can be bookmarked or shared. The server
// searches and sends 24 artists at a time (GET /api/performers/search), so
// the page stays light however many artists there are. "Recomandate" is the
// server's ranking (perform-hub-backend-main/utils/ranking.js).
const FILTER_KEYS = ["q", "gen", "oras", "data"]
const PAGE_SIZE = 24
// Words are searched once typing pauses for this long
const TYPING_PAUSE_MS = 300

const formatLongDate = (isoDate) =>
  new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${isoDate}T12:00:00`),
  )

const BrowsePerformers = () => {
  const { t } = useTranslation()
  const { filterOptions, fetchFilterOptions, searchPerformers } = usePerformerStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFiltersOnMobile, setShowFiltersOnMobile] = useState(false)
  const [results, setResults] = useState({ items: [], total: 0, page: 0, hasMore: false })
  const [status, setStatus] = useState("loading") // loading | more | ready | error
  const [error, setError] = useState("")
  const latestRequest = useRef(0)

  useEffect(() => {
    fetchFilterOptions()
  }, [fetchFilterOptions])

  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ""]))
  const sort = searchParams.get("ordine") === "noi" ? "newest" : "recommended"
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

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  // Keeps the chosen order
  const clearFilters = () => setSearchParams(sort === "newest" ? { ordine: "noi" } : {}, { replace: true })

  const [typed, setTyped] = useState(filters.q)
  useEffect(() => {
    const timer = setTimeout(() => setTyped(filters.q), TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [filters.q])

  // Page 1 replaces the list (new filters); later pages add to it. Answers to
  // an older search that arrive late are ignored.
  const load = useCallback(
    async (page) => {
      const request = ++latestRequest.current
      setStatus(page === 1 ? "loading" : "more")
      try {
        const data = await searchPerformers({
          q: typed,
          gen: filters.gen,
          oras: filters.oras,
          data: filters.data,
          sort,
          page,
          limit: PAGE_SIZE,
        })
        if (request !== latestRequest.current) return
        setResults((previous) => ({ ...data, items: page === 1 ? data.items : [...previous.items, ...data.items] }))
        setStatus("ready")
      } catch (err) {
        if (request !== latestRequest.current) return
        setError(apiErrorMessage(err, i18n.t("Nu am putut încărca artiștii.")))
        setStatus("error")
      }
    },
    [typed, filters.gen, filters.oras, filters.data, sort, searchPerformers],
  )

  useEffect(() => {
    load(1)
  }, [load])

  const firstLoad = status === "loading" && results.items.length === 0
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
            onChange={(e) => setParam("q", e.target.value)}
            placeholder={t("Nume sau descriere")}
            className="input bg-white"
          />
        </div>
        <div>
          <label htmlFor="filter-gen" className={fieldLabel}>
            {t("Gen")}
          </label>
          <select id="filter-gen" value={filters.gen} onChange={(e) => setParam("gen", e.target.value)} className="input bg-white">
            <option value="">{t("Orice gen")}</option>
            {filterOptions.genres.map((genre) => (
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
          <select id="filter-oras" value={filters.oras} onChange={(e) => setParam("oras", e.target.value)} className="input bg-white">
            <option value="">{t("Orice oraș")}</option>
            {cityChoices(filterOptions.cities).map((city) => (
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
            onChange={(e) => setParam("data", e.target.value)}
            className="bg-white"
          />
        </div>
      </form>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm text-[hsl(var(--muted-foreground))]" aria-live="polite">
          {firstLoad
            ? t("Se încarcă artiștii…")
            : filters.data
              ? t("count.artistsFreeOn", { count: results.total, date: formatLongDate(filters.data) })
              : t("count.artists", { count: results.total })}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {activeFilterCount > 0 && (
            <button type="button" onClick={clearFilters} className="min-h-[44px] px-2 text-sm font-medium text-[hsl(var(--primary))]">
              {t("Șterge filtrele")}
            </button>
          )}
          <label className="flex items-center gap-2 text-sm">
            <span className="text-[hsl(var(--muted-foreground))]">{t("Ordonează")}</span>
            <select
              value={sort}
              onChange={(e) => setParam("ordine", e.target.value === "newest" ? "noi" : "")}
              className="input h-10 w-auto bg-white py-0"
            >
              <option value="recommended">{t("Recomandate")}</option>
              <option value="newest">{t("Cele mai noi")}</option>
            </select>
          </label>
        </div>
      </div>

      {status === "error" ? (
        <div role="alert" className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-6 py-10 text-center text-red-700">
          <p>{error}</p>
          <button type="button" onClick={() => load(1)} className="btn-outline mt-4 h-11">
            {t("Încearcă din nou")}
          </button>
        </div>
      ) : firstLoad ? (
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
      ) : results.items.length > 0 ? (
        <>
          {/* For screen readers: the cards' names (h3) sit under this heading */}
          <h2 className="sr-only">{t("Rezultatele căutării")}</h2>
          {/* While a new search runs, the previous results stay (slightly faded) */}
          <div
            className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${status === "loading" ? "opacity-60" : ""}`}
            aria-busy={status === "loading"}
          >
            {results.items.map((performer, index) => (
              <PerformerCard key={performer._id} performer={performer} priority={index < 3} />
            ))}
          </div>
          {results.hasMore && (
            <div className="mt-8 text-center">
              <button type="button" onClick={() => load(results.page + 1)} disabled={status === "more"} className="btn-outline h-11 px-6">
                {status === "more" ? t("Se încarcă…") : t("Arată mai mulți artiști")}
              </button>
            </div>
          )}
        </>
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
