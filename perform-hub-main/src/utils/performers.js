import { formatLocation } from "./text"
import { locale } from "../i18n"

// The city filter's choices, from the server's list (GET /api/performers/filters
// sends { value: "chisinau", label: "chisinau" }): known cities get their
// proper name (Russian on the Russian site), sorted by what's shown
export const cityChoices = (cities = []) =>
  cities
    .map(({ value, label }) => ({ value, label: formatLocation(label) }))
    .sort((a, b) => a.label.localeCompare(b.label, locale()))
