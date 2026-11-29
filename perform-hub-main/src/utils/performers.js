import { formatLocation, normalizeText } from "./text"
import { upcomingDates } from "./availability"

// Filter options built from the performers that exist, so the lists never
// offer a genre or city with no one in it.

export const genreOptions = (performers = []) =>
  [...new Set(performers.map((p) => p.genre).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ro"))

// One option per city, however its spelling varies in the data
// ("Chisinau", "chisinau" and "Chișinău" are one option, value "chisinau")
export const cityOptions = (performers = []) =>
  [
    ...new Map(
      performers
        .filter((p) => normalizeText(p.location))
        .map((p) => [normalizeText(p.location), formatLocation(p.location)]),
    ),
  ]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "ro"))

// Does the performer have this date (YYYY-MM-DD) among their upcoming dates?
export const isFreeOn = (performer, date) => upcomingDates(performer.availability).includes(date)
