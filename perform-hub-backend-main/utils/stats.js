// The numbers behind the private "Cifrele SunăBine" page: totals, how
// booking requests turn out, and week-by-week growth. Everything is counted
// from the database; no visitor is tracked.
import Booking from "../models/Booking.js"
import User from "../models/User.js"
import { todayInMoldova } from "./bookingRules.js"

const TIME_ZONE = "Europe/Chisinau"

// Who may open the stats: the emails listed in ADMIN_EMAILS (comma-separated)
export const isAdminEmail = (email) =>
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .includes(String(email || "").toLowerCase())

// "YYYY-MM-DD" ± days
const addDays = (isoDate, days) => {
  const date = new Date(`${isoDate}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

// The Mondays of the last `count` weeks (Moldova time), oldest first
export function lastWeekStarts(count, now = new Date()) {
  const today = todayInMoldova(now)
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7 // Monday = 0
  const thisMonday = addDays(today, -weekday)
  return Array.from({ length: count }, (_, i) => addDays(thisMonday, -7 * (count - 1 - i)))
}

// Older documents may lack createdAt; the id holds the creation time too
const createdAt = { $ifNull: ["$createdAt", { $toDate: "$_id" }] }
const weekOf = (date) => ({
  $dateToString: {
    date: { $dateTrunc: { date, unit: "week", startOfWeek: "monday", timezone: TIME_ZONE } },
    format: "%Y-%m-%d",
    timezone: TIME_ZONE,
  },
})

// Counts per week as an array aligned with `weeks`
async function perWeek(model, match, weeks, dateField = createdAt) {
  const rows = await model.aggregate([
    { $match: match },
    { $group: { _id: weekOf(dateField), count: { $sum: 1 } } },
  ])
  const byWeek = Object.fromEntries(rows.map((row) => [row._id, row.count]))
  return weeks.map((week) => byWeek[week] || 0)
}

// Groups free-text values ("Chișinău", "chisinau ") under one label: the most
// common spelling. Largest first.
function tally(values, limit = 8) {
  const groups = new Map()
  for (const raw of values) {
    const label = String(raw || "").trim()
    if (!label) continue
    const key = label.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    const group = groups.get(key) || { count: 0, spellings: new Map() }
    group.count += 1
    group.spellings.set(label, (group.spellings.get(label) || 0) + 1)
    groups.set(key, group)
  }
  return [...groups.values()]
    .map(({ count, spellings }) => ({
      label: [...spellings.entries()].sort((a, b) => b[1] - a[1])[0][0],
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
}

const median = (numbers) => {
  if (!numbers.length) return null
  const sorted = [...numbers].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export async function computeStats({ weekCount = 12, now = new Date() } = {}) {
  const today = todayInMoldova(now)
  const weeks = lastWeekStarts(weekCount, now)

  const [performers, clientCount, bookings] = await Promise.all([
    User.find({ role: "performer" }).select("availability profileImage location genre").lean(),
    User.countDocuments({ role: "client" }),
    Booking.find({})
      .select("status canceledBy answeredAt createdAt date eventType")
      .lean(),
  ])

  // How each request turned out. A request counts as confirmed if the
  // performer ever confirmed it, even if it was canceled later (only
  // confirmed bookings can be canceled after an answer). answeredAt exists
  // from December 2026; older answers are recognized by their status.
  const wasConfirmed = (b) =>
    b.status === "confirmed" || b.canceledBy === "performer" || (b.status === "canceled" && Boolean(b.answeredAt))
  const confirmed = bookings.filter(wasConfirmed)
  const rejected = bookings.filter((b) => b.status === "rejected")
  const pending = bookings.filter((b) => b.status === "pending")
  const withdrawn = bookings.filter((b) => b.status === "canceled" && !wasConfirmed(b))
  const answered = confirmed.length + rejected.length
  const answerHours = bookings
    .filter((b) => b.answeredAt && b.createdAt)
    .map((b) => (new Date(b.answeredAt) - new Date(b.createdAt)) / 36e5)

  const bookable = performers.filter((p) =>
    (p.availability || []).some((item) => (typeof item === "string" ? item : item?.date) >= today),
  )

  const [newPerformers, newClients, requests] = await Promise.all([
    perWeek(User, { role: "performer" }, weeks),
    perWeek(User, { role: "client" }, weeks),
    perWeek(Booking, {}, weeks),
  ])

  return {
    generatedAt: now.toISOString(),
    weeks,
    totals: {
      performers: performers.length,
      performersWithPhoto: performers.filter((p) => p.profileImage).length,
      performersBookable: bookable.length,
      clients: clientCount,
      requests: bookings.length,
      upcomingConfirmed: bookings.filter((b) => b.status === "confirmed" && b.date >= today).length,
    },
    funnel: {
      requests: bookings.length,
      answered,
      confirmed: confirmed.length,
      rejected: rejected.length,
      pending: pending.length,
      withdrawn: withdrawn.length,
    },
    rates: {
      // Of the requests a performer could answer (not withdrawn first)
      answerRate: bookings.length - withdrawn.length ? answered / (bookings.length - withdrawn.length) : null,
      confirmationRate: answered ? confirmed.length / answered : null,
      medianAnswerHours: median(answerHours),
      answerTimesMeasured: answerHours.length,
    },
    perWeek: { newPerformers, newClients, requests },
    breakdowns: {
      cities: tally(performers.map((p) => p.location)),
      genres: tally(performers.map((p) => p.genre)),
      eventTypes: tally(bookings.map((b) => b.eventType)),
    },
  }
}
