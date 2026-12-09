// Business rules for bookings, kept in one place so routes and tests agree.

export const TIME_ZONE = "Europe/Chisinau"

// Clients may cancel until this long before the event starts
export const CLIENT_CANCEL_NOTICE_HOURS = 48

// Status changes a performer may make through PUT /bookings/:id/status.
// Cancelling has its own route because it needs a reason and the 48-hour rule.
export const PERFORMER_STATUS_TRANSITIONS = {
  pending: ["confirmed", "rejected"],
  confirmed: [],
  rejected: [],
  canceled: [],
}

export const ACTIVE_STATUSES = ["pending", "confirmed"]

// Did the performer ever confirm this request? True even if it was canceled
// later (only confirmed bookings can be canceled after an answer).
// answeredAt exists from December 2026; older answers are recognized by
// their status.
export const wasConfirmed = (booking) =>
  booking.status === "confirmed" ||
  booking.canceledBy === "performer" ||
  (booking.status === "canceled" && Boolean(booking.answeredAt))

// Offset of `timeZone` from UTC at the given instant, in milliseconds
function timeZoneOffsetMs(utcMs, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs))
  const get = (type) => Number(parts.find((p) => p.type === type).value)
  const asIfUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"))
  return asIfUtc - utcMs
}

// When a booking starts, as a real instant. `date` is "YYYY-MM-DD" and `time`
// is "HH:MM", both in Moldovan local time.
export function eventStartsAt(date, time = "00:00", timeZone = TIME_ZONE) {
  const [y, m, d] = date.split("-").map(Number)
  const [hh, mm] = time.split(":").map(Number)
  const naiveUtc = Date.UTC(y, m - 1, d, hh, mm)
  return new Date(naiveUtc - timeZoneOffsetMs(naiveUtc, timeZone))
}

// Today's date in Moldova as "YYYY-MM-DD" (the en-CA locale formats dates that way)
export const todayInMoldova = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now)

export function hoursUntilEvent(booking, now = new Date()) {
  return (eventStartsAt(booking.date, booking.timeSlot?.start) - now) / 36e5
}

// Error with an HTTP status and a short machine-readable code the frontend can
// translate (e.g. into Romanian)
export class BookingRuleError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const sendRuleError = (res, err) => res.status(err.status).json({ code: err.code, message: err.message })
