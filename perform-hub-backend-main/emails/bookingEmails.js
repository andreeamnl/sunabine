// The emails sent about a booking, in Romanian. Each function returns
// { subject, html, text }; emails/notifyBooking.js decides who gets which.
import { b, email, siteUrl } from "./layout.js"

// Romanian names for the event types stored in English (same as the
// website's src/utils/labels.js)
const EVENT_TYPES = {
  Wedding: "Nuntă",
  "Corporate Event": "Eveniment corporativ",
  "Birthday Party": "Zi de naștere",
  Concert: "Concert",
  Festival: "Festival",
  "Private Party": "Petrecere privată",
  Other: "Altul",
}

// "2026-12-06" → "duminică, 6 decembrie 2026"
export const formatDate = (isoDate) =>
  new Intl.DateTimeFormat("ro-RO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T12:00:00Z`))

// "2026-12-06" → "6 decembrie"
const shortDate = (isoDate) =>
  new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  )

// A whole-day booking is stored as 00:00–23:59
const formatTime = (slot) =>
  !slot || (slot.start === "00:00" && slot.end === "23:59") ? "Toată ziua" : `${slot.start}–${slot.end}`

const eventDetails = (booking) => [
  ["Data", formatDate(booking.date)],
  ["Ora", formatTime(booking.timeSlot)],
  ["Eveniment", EVENT_TYPES[booking.eventType] || booking.eventType],
  ["Locația", booking.eventLocation],
]

// To the performer: someone sent a booking request
export function requestToPerformer({ booking, performer }) {
  return email(`Cerere nouă de rezervare pentru ${shortDate(booking.date)}`, {
    heading: "Ai o cerere nouă de rezervare",
    paragraphs: [`Bună, ${b(performer.name)}! ${b(booking.clientName)} vrea să te rezerve:`],
    details: eventDetails(booking),
    quote: booking.message || booking.eventDetails || null,
    button: { label: "Vezi cererea și răspunde", url: siteUrl("/dashboard") },
    footnote: "Clientul primește un email când confirmi sau refuzi cererea.",
  })
}

// To the client: their request was sent
export function requestReceivedToClient({ booking, performer }) {
  return email(`Cererea ta către ${performer.name} a fost trimisă`, {
    heading: "Cererea ta a fost trimisă",
    paragraphs: [
      `Bună, ${b(booking.clientName)}! Am trimis cererea ta către ${b(performer.name)}.`,
      "Îți scriem din nou imediat ce artistul confirmă sau refuză. Datele de contact ale artistului apar după confirmare.",
    ],
    details: eventDetails(booking),
    button: { label: "Vezi rezervările tale", url: siteUrl("/dashboard") },
  })
}

// To the client: the performer confirmed
export function confirmedToClient({ booking, performer }) {
  return email(`${performer.name} a confirmat rezervarea din ${shortDate(booking.date)}`, {
    heading: "Rezervarea ta este confirmată",
    paragraphs: [
      `Vești bune, ${b(booking.clientName)}! ${b(performer.name)} a confirmat rezervarea.`,
      "Acum îi poți scrie sau telefona direct artistului ca să stabiliți detaliile.",
    ],
    details: [...eventDetails(booking), ["Telefon", performer.phone], ["Email", performer.email]],
    button: { label: "Vezi rezervarea", url: siteUrl("/dashboard") },
    footnote: "Poți anula din panoul tău până cu 48 de ore înainte de eveniment; după aceea, vorbește direct cu artistul.",
  })
}

// To the client: the performer declined
export function rejectedToClient({ booking, performer }) {
  return email(`${performer.name} nu este disponibil pe ${shortDate(booking.date)}`, {
    heading: "Cererea ta nu a fost acceptată",
    paragraphs: [
      `Bună, ${b(booking.clientName)}. Din păcate, ${b(performer.name)} nu poate accepta cererea pentru ${b(formatDate(booking.date))}.`,
      "Alți artiști pot fi liberi în aceeași zi:",
    ],
    button: { label: "Vezi cine e liber atunci", url: siteUrl(`/browse?data=${booking.date}`) },
  })
}

// To the performer: the client canceled
export function canceledByClientToPerformer({ booking, performer }) {
  return email(`Rezervare anulată: ${shortDate(booking.date)}`, {
    heading: "O rezervare a fost anulată",
    paragraphs: [
      `Bună, ${b(performer.name)}. ${b(booking.clientName)} a anulat rezervarea:`,
      "Intervalul este din nou liber pentru alte cereri.",
    ],
    details: eventDetails(booking),
    button: { label: "Vezi rezervările", url: siteUrl("/dashboard") },
  })
}

// To the client: the performer canceled a confirmed booking (with a reason)
export function canceledByPerformerToClient({ booking, performer }) {
  return email(`${performer.name} a anulat rezervarea din ${shortDate(booking.date)}`, {
    heading: "Artistul a anulat rezervarea",
    paragraphs: [
      `Bună, ${b(booking.clientName)}. Ne pare rău: ${b(performer.name)} a anulat rezervarea pentru ${b(formatDate(booking.date))}. Motivul dat:`,
    ],
    quote: booking.cancellationReason,
    button: { label: "Caută alt artist liber atunci", url: siteUrl(`/browse?data=${booking.date}`) },
  })
}
