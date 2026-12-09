import express from "express"
import User from "../models/User.js"
import { authenticateToken, requireRole } from "../middleware/auth.js"
import { validate } from "../middleware/validate.js"
import { availabilityBody, idParams, performerSearchQuery, profileBody } from "../validation/schemas.js"
import { logError } from "../utils/log.js"
import { countUpcomingDates, pickFeatured, refreshAllRankingsIfStale, refreshRanking } from "../utils/ranking.js"
import { escapeRegex, normalizeText } from "../utils/text.js"

const router = express.Router()

// Fields never shown on public performer pages. Contact details are only
// shared with a client once their booking is confirmed (see bookings routes).
const PRIVATE_FIELDS = "-password -email -phone"

// What a card in a list needs: no contact details, no full calendar, the
// description cut to what fits
const CARD_FIELDS = "name genre location bio profileImage availability createdAt"
const BIO_ON_CARD = 200
function toCard(performer, now = new Date()) {
  const bio = String(performer.bio || "")
  return {
    _id: performer._id,
    name: performer.name,
    genre: performer.genre || "",
    location: performer.location || "",
    bio: bio.length > BIO_ON_CARD ? `${bio.slice(0, BIO_ON_CARD - 1).replace(/\s+\S*$/, "")}…` : bio,
    profileImage: performer.profileImage || "",
    freeDates: countUpcomingDates(performer.availability, now),
  }
}

// "Recomandate" (see utils/ranking.js) or newest first; _id keeps pages stable
const SORTS = {
  recommended: { "ranking.ready": -1, "ranking.score": -1, createdAt: -1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
}

// The artists page: filters, a page of cards at a time (24 by default)
//   ?q=jazz&gen=Rock&oras=chisinau&data=2026-12-31&sort=newest&page=2
// Answers { items, total, page, pageSize, hasMore }.
router.get("/search", validate({ query: performerSearchQuery }), async (req, res) => {
  try {
    refreshAllRankingsIfStale()
    const { q, gen, oras, data, sort, page, limit } = req.validQuery

    const filter = { role: "performer" }
    if (gen) filter.genre = gen
    if (oras) filter.cityKey = normalizeText(oras)
    // Dates are stored as { date, timeSlots } (older profiles: plain strings)
    if (data) filter.$or = [{ "availability.date": data }, { availability: data }]
    // Every word must appear somewhere in the name or description, in any order
    const words = normalizeText(q).split(/\s+/).filter(Boolean).slice(0, 8)
    if (words.length) filter.$and = words.map((word) => ({ searchText: { $regex: escapeRegex(word) } }))

    const [performers, total] = await Promise.all([
      User.find(filter)
        .sort(SORTS[sort])
        .skip((page - 1) * limit)
        .limit(limit)
        .select(CARD_FIELDS)
        .lean(),
      User.countDocuments(filter),
    ])
    res.json({ items: performers.map((p) => toCard(p)), total, page, pageSize: limit, hasMore: page * limit < total })
  } catch (error) {
    logError("Search performers error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// The home page's "Artiști recomandați": six of the best ready artists,
// changing daily, at most two per genre (see pickFeatured). Candidates are
// the best five of each genre, so one busy genre can't crowd out the rest.
// If fewer than six are ready, artists with a photo fill the row, best first.
const FEATURED_COUNT = 6
const CANDIDATES_PER_GENRE = 5
const MAX_GENRES = 12
router.get("/featured", async (req, res) => {
  try {
    refreshAllRankingsIfStale()
    const bestPerGenre = await User.aggregate([
      { $match: { role: "performer", "ranking.ready": true } },
      {
        $group: {
          _id: "$genre",
          best: { $max: "$ranking.score" },
          ids: { $topN: { n: CANDIDATES_PER_GENRE, sortBy: { "ranking.score": -1, _id: 1 }, output: "$_id" } },
        },
      },
      { $sort: { best: -1 } },
      { $limit: MAX_GENRES },
    ])
    const candidates = await User.find({ _id: { $in: bestPerGenre.flatMap((genre) => genre.ids) } })
      .select(`${CARD_FIELDS} +ranking`)
      .lean()
    candidates.sort((a, b) => b.ranking.score - a.ranking.score)
    const picked = pickFeatured(candidates, { count: FEATURED_COUNT })

    for (const extra of [{ profileImage: { $exists: true, $nin: [null, ""] } }, {}]) {
      if (picked.length >= FEATURED_COUNT) break
      const more = await User.find({ role: "performer", _id: { $nin: picked.map((p) => p._id) }, ...extra })
        .sort(SORTS.recommended)
        .limit(FEATURED_COUNT - picked.length)
        .select(CARD_FIELDS)
        .lean()
      picked.push(...more)
    }
    res.json({ items: picked.map((p) => toCard(p)) })
  } catch (error) {
    logError("Featured performers error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// The choices for the genre and city filters: only ones some artist has.
// Cities are grouped however they're spelled ("Chisinau", "chisinau" and
// "Chișinău" are one, value "chisinau"), labelled with the commonest spelling.
router.get("/filters", async (req, res) => {
  try {
    const rows = await User.aggregate([
      { $match: { role: "performer" } },
      { $group: { _id: { genre: "$genre", location: "$location" }, count: { $sum: 1 } } },
    ])
    const genres = [...new Set(rows.map((row) => String(row._id.genre || "").trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "ro"),
    )
    const cities = new Map()
    for (const row of rows) {
      const label = String(row._id.location || "").trim()
      const value = normalizeText(label)
      if (!value) continue
      const city = cities.get(value) || { value, label, count: 0, best: 0 }
      city.count += row.count
      if (row.count > city.best) Object.assign(city, { label, best: row.count })
      cities.set(value, city)
    }
    res.json({
      genres,
      cities: [...cities.values()].map(({ value, label }) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "ro")),
    })
  } catch (error) {
    logError("Performer filters error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Every artist with their full public profile. The website itself uses the
// routes above; this one is for the build's sitemap and link previews
// (perform-hub-main/scripts/seo-files.mjs).
router.get("/", async (req, res) => {
  try {
    const performers = await User.find({ role: "performer" }).select(PRIVATE_FIELDS)
    res.json(performers)
  } catch (error) {
    logError("Error fetching performers", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get performer by ID
router.get("/:id", validate({ params: idParams }), async (req, res) => {
  try {
    const performer = await User.findOne({ _id: req.params.id, role: "performer" }).select(PRIVATE_FIELDS)
    if (!performer) {
      return res.status(404).json({ message: "Performer not found" })
    }

    res.json(performer)
  } catch (error) {
    logError("Get performer error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Update performer availability (upcoming dates only, each with valid time slots)
router.post(
  "/availability",
  authenticateToken,
  requireRole("performer"),
  validate({ body: availabilityBody }),
  async (req, res) => {
    try {
      const { dates } = req.body
      const user = req.currentUser

      user.availability = dates
      await user.save()
      await refreshRanking(user._id)

      res.json({ message: "Availability updated successfully", user })
    } catch (error) {
      logError("Update availability error", error)
      res.status(500).json({ message: "Server error" })
    }
  },
)

// Update performer profile (https image links only, bio up to 500 characters, ...)
router.put("/profile", authenticateToken, validate({ body: profileBody }), async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    // Update text fields from req.body
    const { bio, genre, location, phone, profileImage, bannerImage, media } = req.body

    // Update fields if provided
    if (bio !== undefined) user.bio = bio
    if (genre !== undefined) user.genre = genre
    if (location !== undefined) user.location = location
    if (phone !== undefined) user.phone = phone
    if (profileImage !== undefined) user.profileImage = profileImage
    if (bannerImage !== undefined) user.bannerImage = bannerImage

    // Handle media array
    if (media && Array.isArray(media)) {
      user.media = media
    }

    await user.save()
    if (user.role === "performer") await refreshRanking(user._id)

    res.json({ message: "Profile updated successfully", user })
  } catch (error) {
    logError("Update profile error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
