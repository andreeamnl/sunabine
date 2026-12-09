// The order artists are shown in ("Recomandate") and the home page's picks.
//
// Every artist gets a score from 0 to 100 from what they do on SunăBine,
// not from how many people look at them (views are easy to inflate, and a
// pure popularity order would keep the first artists on top forever):
//
//   up to 25  free dates in the next 60 days (5 or more = full points)
//   up to 25  reliability: how many requests they answer (15) and how fast (10)
//   up to 20  track record: confirmed bookings (diminishing: the 20th adds little)
//   up to 15  profile: photo, description, banner, photos and videos
//   up to 15  new on SunăBine: full in the first days, gone after 45 days
//   minus up to 20 for requests left unanswered and confirmed bookings they canceled
//
// Reliability starts from an assumed average and moves towards the artist's
// own record as answers add up, so one quick answer can't put a new artist
// above someone with fifty. An artist is "ready" with a photo, a description
// and a free date in the next 90 days; ready artists always come first.
//
// Scores are stored on each artist (ranking.score / ranking.ready), so
// sorting thousands of artists is a plain indexed query. They're refreshed
// when an artist's profile, dates or bookings change, and all of them at
// least every few hours (some parts depend on today's date).
import Booking from "../models/Booking.js"
import User from "../models/User.js"
import { todayInMoldova, wasConfirmed } from "./bookingRules.js"
import { runInBackground } from "./email.js"
import { logError } from "./log.js"
import { normalizeText } from "./text.js"

export const RANKING = {
  readyWithinDays: 90,
  soonWithinDays: 60,
  freeDatesForFullPoints: 5,
  newArtistDays: 45,
  // A request still unanswered after this many days counts as ignored
  answerWithinDays: 7,
  // Answers within this many hours get full speed points, none after a week
  fastAnswerHours: 12,
  slowAnswerHours: 168,
  confirmedForFullPoints: 20,
  // The assumed record every artist starts from, worth this many requests
  priorAnswerRate: 0.7,
  priorSpeed: 0.5,
  priorWeight: 3,
  // How often all scores are recalculated
  refreshEveryHours: 6,
}

const DAY_MS = 24 * 60 * 60 * 1000

// "YYYY-MM-DD" + days
const addDays = (isoDate, days) => {
  const date = new Date(`${isoDate}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const datesOf = (availability = []) =>
  (Array.isArray(availability) ? availability : [])
    .map((item) => (typeof item === "string" ? item : item?.date))
    .filter((date) => typeof date === "string")

// Upcoming free dates (today included), for the cards' "3 date libere"
export const countUpcomingDates = (availability, now = new Date()) => {
  const today = todayInMoldova(now)
  return datesOf(availability).filter((date) => date >= today).length
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const round1 = (value) => Math.round(value * 10) / 10

// How quickly one answer came, from 1 (within 12 hours) to 0 (a week or more)
const speedOf = (hours) =>
  clamp((RANKING.slowAnswerHours - hours) / (RANKING.slowAnswerHours - RANKING.fastAnswerHours), 0, 1)

// The score of one artist. `bookings` are the requests they received (any
// status). Returns { score, ready, parts } — parts explain the score.
export function scorePerformer(performer, bookings = [], now = new Date()) {
  const today = todayInMoldova(now)
  const dates = datesOf(performer.availability).filter((date) => date >= today)
  const freeSoon = dates.filter((date) => date <= addDays(today, RANKING.soonWithinDays)).length
  const freeForReady = dates.filter((date) => date <= addDays(today, RANKING.readyWithinDays)).length

  // Requests and what became of them
  const answeredLate = (b) => now - new Date(b.createdAt) > RANKING.answerWithinDays * DAY_MS
  const ignored = bookings.filter((b) => b.status === "pending" && (b.date < today || answeredLate(b))).length
  const answered = bookings.filter((b) => wasConfirmed(b) || b.status === "rejected")
  const answerable = answered.length + ignored
  const speeds = answered
    .filter((b) => b.answeredAt && b.createdAt)
    .map((b) => speedOf((new Date(b.answeredAt) - new Date(b.createdAt)) / 36e5))
  const canceledByThem = bookings.filter((b) => b.canceledBy === "performer").length
  const confirmed = bookings.filter((b) => wasConfirmed(b) && b.canceledBy !== "performer").length

  const { priorAnswerRate, priorSpeed, priorWeight } = RANKING
  const answerRate = (answered.length + priorWeight * priorAnswerRate) / (answerable + priorWeight)
  const speed = (speeds.reduce((sum, s) => sum + s, 0) + priorWeight * priorSpeed) / (speeds.length + priorWeight)

  const ageDays = (now - new Date(performer.createdAt || now)) / DAY_MS
  const bio = String(performer.bio || "").trim()
  const mediaCount = Array.isArray(performer.media) ? performer.media.length : 0

  const parts = {
    availability: 25 * (Math.min(freeSoon, RANKING.freeDatesForFullPoints) / RANKING.freeDatesForFullPoints),
    reliability: 15 * answerRate + 10 * speed,
    trackRecord: 20 * Math.min(1, Math.log1p(confirmed) / Math.log1p(RANKING.confirmedForFullPoints)),
    profile:
      (performer.profileImage ? 5 : 0) +
      (bio.length >= 60 ? 3 : bio ? 1 : 0) +
      (performer.bannerImage ? 2 : 0) +
      5 * (Math.min(mediaCount, 6) / 6),
    newArtist: 15 * clamp(1 - ageDays / RANKING.newArtistDays, 0, 1),
    penalty: 0 - Math.min(20, 4 * ignored + 5 * canceledByThem),
  }
  for (const key of Object.keys(parts)) parts[key] = round1(parts[key])

  const total = Object.values(parts).reduce((sum, value) => sum + value, 0)
  return {
    score: round1(clamp(total, 0, 100)),
    ready: Boolean(performer.profileImage && bio && freeForReady > 0),
    parts,
  }
}

// Recalculates and stores the scores of the given artists (ids), or of every
// artist when no ids are given. Also fills in the fields search uses.
// Returns how many artists changed.
export async function refreshRankings({ ids, now = new Date() } = {}) {
  const match = { role: "performer", ...(ids ? { _id: { $in: ids } } : {}) }
  const performers = await User.find(match)
    .select("name bio location availability profileImage bannerImage media createdAt +ranking +cityKey +searchText")
    .lean()
  if (performers.length === 0) return 0

  const bookings = await Booking.find(ids ? { performer: { $in: ids } } : {})
    .select("performer status canceledBy answeredAt createdAt date")
    .lean()
  const byPerformer = new Map()
  for (const booking of bookings) {
    const key = String(booking.performer)
    if (!byPerformer.has(key)) byPerformer.set(key, [])
    byPerformer.get(key).push(booking)
  }

  // Only artists whose score or search fields changed are written, so the
  // refresh of thousands stays light on the database
  const updates = []
  for (const performer of performers) {
    const { score, ready } = scorePerformer(performer, byPerformer.get(String(performer._id)), now)
    const cityKey = normalizeText(performer.location)
    const searchText = normalizeText(`${performer.name} ${performer.bio || ""}`)
    const stored = performer.ranking
    if (stored?.score === score && stored?.ready === ready && performer.cityKey === cityKey && performer.searchText === searchText) {
      continue
    }
    updates.push({
      updateOne: {
        filter: { _id: performer._id },
        update: { $set: { ranking: { score, ready, computedAt: now }, cityKey, searchText } },
      },
    })
  }
  if (updates.length) await User.bulkWrite(updates, { ordered: false })
  return updates.length
}

// After an artist's profile, dates or bookings change. Never fails the
// request that caused it: a stale score is better than an error.
export async function refreshRanking(performerId) {
  if (!performerId) return
  try {
    await refreshRankings({ ids: [performerId] })
  } catch (error) {
    logError("Ranking refresh", error)
  }
}

// Recalculates everyone in the background when the last full run is older
// than RANKING.refreshEveryHours (or hasn't happened since the server
// started). Called by the listing routes, so it runs while people browse.
let lastFullRefresh = 0
let fullRefreshRunning = null
export function refreshAllRankingsIfStale(now = Date.now()) {
  if (fullRefreshRunning || now - lastFullRefresh < RANKING.refreshEveryHours * 36e5) return fullRefreshRunning
  lastFullRefresh = now
  fullRefreshRunning = runInBackground("Ranking refresh (all)", () => refreshRankings()).finally(() => {
    fullRefreshRunning = null
  })
  return fullRefreshRunning
}

// Tests start each case with an empty database
export const resetRankingRefreshClock = () => {
  lastFullRefresh = 0
}

// ---------- The home page's picks ----------

// A number from 0 to 1 that's the same for the same text (here: day + artist)
function seededRandom(text) {
  let hash = 2166136261
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return ((hash >>> 0) + 1) / 4294967297
}

// Picks `count` artists from the best candidates: higher scores are more
// likely, the choice changes once a day (so more artists get seen), and no
// more than `perGenre` share a genre. Candidates come sorted best first.
export function pickFeatured(candidates, { count = 6, perGenre = 2, day = todayInMoldova() } = {}) {
  const shuffled = candidates
    .map((artist) => ({
      artist,
      // Weighted random order (Efraimidis–Spirakis): random^(1/weight)
      key: Math.pow(seededRandom(`${day}:${artist._id}`), 1 / (1 + (artist.ranking?.score ?? 0))),
    }))
    .sort((a, b) => b.key - a.key)
    .map(({ artist }) => artist)

  const picked = []
  const perGenreCount = new Map()
  for (const artist of shuffled) {
    if (picked.length === count) break
    const genre = artist.genre || ""
    if ((perGenreCount.get(genre) || 0) >= perGenre) continue
    perGenreCount.set(genre, (perGenreCount.get(genre) || 0) + 1)
    picked.push(artist)
  }
  // Too few genres to fill the row: take the next best regardless of genre
  for (const artist of shuffled) {
    if (picked.length === count) break
    if (!picked.includes(artist)) picked.push(artist)
  }
  return picked
}
