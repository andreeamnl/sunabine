// Romanian labels for values that are stored in English in the database.
// The stored values stay unchanged, so old and new bookings stay consistent.

export const EVENT_TYPES = {
  Wedding: "Nuntă",
  "Corporate Event": "Eveniment corporativ",
  "Birthday Party": "Zi de naștere",
  Concert: "Concert",
  Festival: "Festival",
  "Private Party": "Petrecere privată",
  Other: "Altul",
}

export const eventTypeLabel = (value) => EVENT_TYPES[value] || value

export const BOOKING_STATUSES = {
  pending: "În așteptare",
  confirmed: "Confirmată",
  rejected: "Refuzată",
  canceled: "Anulată",
}

export const statusLabel = (status) => BOOKING_STATUSES[status] || status

// Genres are stored in English (the sign-up form's values); most read the same
// in Romanian, the rest get a Romanian label
export const GENRES = {
  Rock: "Rock",
  Pop: "Pop",
  Jazz: "Jazz",
  Classical: "Clasică",
  Electronic: "Electronică",
  "Hip Hop": "Hip-hop",
  "R&B": "R&B",
  Country: "Country",
  Folk: "Folk",
  Other: "Altul",
}

export const genreLabel = (value) => GENRES[value] || value
