// The emails sent about a booking, in Romanian. Each function returns
// { subject, html, text }; routes/bookings.js decides who gets which.
// Everything a person typed (names, messages, reasons) is escaped before it
// goes into the HTML, so it can't add links or markup to an email.

const BRAND = "#ec1329"
const TEXT = "#151b28"
const MUTED = "#5b6475"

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

export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  )

// Address of a page on the website (CLIENT_URL is the website's address)
export const siteUrl = (path = "") =>
  `${(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "")}${path}`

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

// The shared look of every email: white card, short text, one red button.
// Plain tables and inline styles, which every email app understands.
function layout({ heading, paragraphs = [], details = [], quote = null, button = null, footnote = null }) {
  const p = (html) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:${TEXT}">${html}</p>`
  const rows = details
    .filter(([, value]) => value)
    .map(
      ([label, value]) => `<tr>
          <td style="padding:6px 16px 6px 0;font-size:14px;color:${MUTED};white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td>
          <td style="padding:6px 0;font-size:14px;color:${TEXT};font-weight:600">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("")

  return `<!doctype html>
<html lang="ro">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
        <tr><td style="padding:24px 28px 0;font-size:22px;font-weight:800;color:${BRAND}">SunăBine</td></tr>
        <tr><td style="padding:16px 28px 8px">
          <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:${TEXT}">${escapeHtml(heading)}</h1>
          ${paragraphs.map(p).join("\n          ")}
          ${rows ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${rows}</table>` : ""}
          ${
            quote
              ? `<div style="margin:0 0 16px;padding:12px 16px;border-left:3px solid ${BRAND};background:#f9fafb;font-size:15px;line-height:1.5;color:${TEXT};white-space:pre-line">${escapeHtml(quote)}</div>`
              : ""
          }
          ${
            button
              ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="border-radius:8px;background:${BRAND}">
            <a href="${escapeHtml(button.url)}" style="display:inline-block;padding:12px 22px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${escapeHtml(button.label)}</a>
          </td></tr></table>`
              : ""
          }
        </td></tr>
        <tr><td style="padding:16px 28px 24px;border-top:1px solid #e5e7eb;font-size:13px;line-height:1.5;color:${MUTED}">
          ${footnote ? `${footnote}<br>` : ""}Primești acest email pentru că ai un cont pe SunăBine.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// The same email as plain text, for email apps that don't show HTML
function plainText({ heading, paragraphs = [], details = [], quote = null, button = null, footnote = null }) {
  const strip = (html) =>
    html
      .replace(/<[^>]+>/g, "")
      .replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[name])
  return [
    heading,
    "",
    ...paragraphs.map(strip),
    ...details.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
    ...(quote ? ["", `„${quote}”`] : []),
    ...(button ? ["", `${button.label}: ${button.url}`] : []),
    "",
    "—",
    ...(footnote ? [strip(footnote)] : []),
    "SunăBine",
  ].join("\n")
}

const email = (subject, content) => ({ subject, html: layout(content), text: plainText(content) })
const b = (value) => `<strong>${escapeHtml(value)}</strong>`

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
