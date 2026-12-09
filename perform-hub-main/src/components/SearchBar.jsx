import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { todayString } from "../utils/availability"
import { genreLabel } from "../utils/labels"
import DateInput from "./DateInput"

// Hero search: genre, city and date. Opens the browse page with those filters
// in the URL (/browse?gen=Rock&oras=chisinau&data=2026-12-31), so a search
// can also be bookmarked or shared.
const SearchBar = ({ genres = [], cities = [] }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [genre, setGenre] = useState("")
  const [city, setCity] = useState("")
  const [date, setDate] = useState("")

  const handleSubmit = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (genre) params.set("gen", genre)
    if (city) params.set("oras", city)
    if (date) params.set("data", date)
    const query = params.toString()
    navigate(query ? `/browse?${query}` : "/browse")
  }

  const fieldLabel = "block text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-1"

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-3 shadow-xl sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end sm:gap-2 sm:p-2"
      aria-label={t("Caută artiști")}
    >
      <div className="sm:px-3 sm:py-2">
        <label htmlFor="search-genre" className={fieldLabel}>
          {t("Gen")}
        </label>
        <select id="search-genre" value={genre} onChange={(e) => setGenre(e.target.value)} className="input">
          <option value="">{t("Orice gen")}</option>
          {genres.map((g) => (
            <option key={g} value={g}>
              {genreLabel(g)}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:border-l sm:px-3 sm:py-2">
        <label htmlFor="search-city" className={fieldLabel}>
          {t("Oraș")}
        </label>
        <select id="search-city" value={city} onChange={(e) => setCity(e.target.value)} className="input">
          <option value="">{t("Orice oraș")}</option>
          {cities.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:border-l sm:px-3 sm:py-2">
        <label htmlFor="search-date" className={fieldLabel}>
          {t("Data evenimentului")}
        </label>
        <DateInput id="search-date" min={todayString()} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <button type="submit" className="btn-primary btn-lg sm:m-2">
        <svg className="mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
        </svg>
        {t("Caută")}
      </button>
    </form>
  )
}

export default SearchBar
