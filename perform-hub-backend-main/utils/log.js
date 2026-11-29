// Error logging without personal data. Errors from the database can quote the
// values involved (a duplicate sign-up error contains the email address), so
// email addresses and long digit runs (phone numbers) are masked before logging.

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
const PHONE = /\+?\d[\d\s()-]{6,}\d/g

export const redact = (text = "") => String(text).replace(EMAIL, "[email]").replace(PHONE, "[phone]")

export function logError(context, error) {
  // The stack shows where it happened; its first line repeats the message,
  // so the whole thing goes through redact
  const detail = error?.stack || `${error?.name || "Error"}: ${error?.message || error}`
  console.error(`${context}: ${redact(detail)}`)
}
