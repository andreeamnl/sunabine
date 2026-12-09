// Labels for values that are stored in English in the database, in the
// visitor's language (Romanian here; Russian in i18n/ru.js). The stored values
// stay unchanged, so old and new bookings stay consistent.
// Full path: scripts/seo-files.mjs imports this file in Node (always Romanian there)
import i18n, { tKey } from "../i18n/index.js"

export const EVENT_TYPES = {
  Wedding: tKey("Nuntă"),
  "Corporate Event": tKey("Eveniment corporativ"),
  "Birthday Party": tKey("Zi de naștere"),
  Concert: tKey("Concert"),
  Festival: tKey("Festival"),
  "Private Party": tKey("Petrecere privată"),
  Other: tKey("Altul"),
}

// Also accepts a Romanian label stored as the value (some older bookings)
export const eventTypeLabel = (value) => {
  const label = EVENT_TYPES[value] || (Object.values(EVENT_TYPES).includes(value) ? value : null)
  return label ? i18n.t(label) : value
}

export const BOOKING_STATUSES = {
  pending: tKey("În așteptare"),
  confirmed: tKey("Confirmată"),
  rejected: tKey("Refuzată"),
  canceled: tKey("Anulată"),
}

export const statusLabel = (status) => (BOOKING_STATUSES[status] ? i18n.t(BOOKING_STATUSES[status]) : status)

// Genres are stored in English (the sign-up form's values); most read the same
// in every language, the rest get a label
export const GENRES = {
  Rock: "Rock",
  Pop: "Pop",
  Jazz: "Jazz",
  Classical: tKey("Clasică"),
  Electronic: tKey("Electronică"),
  "Hip Hop": "Hip-hop",
  "R&B": "R&B",
  Country: "Country",
  Folk: "Folk",
  Other: tKey("Altul"),
}

export const genreLabel = (value) => (GENRES[value] ? i18n.t(GENRES[value]) : value)
