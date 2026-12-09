import { describe, expect, it } from "vitest"
import User from "../models/User.js"
import { emailsSettled } from "../utils/email.js"
import { pickFeatured, resetRankingRefreshClock, scorePerformer } from "../utils/ranking.js"
import { api, auth, book, createClient, createPerformer, createUser, dateFromToday } from "./helpers.js"

const PHOTO = "https://res.cloudinary.com/demo/image/upload/sample.jpg"
const LONG_BIO = "Trupă de jazz cu cinci membri, cântăm la nunți, cine festive și evenimente de firmă din 2015."
const DAY = 24 * 60 * 60 * 1000
const now = new Date()
const daysAgo = (days) => new Date(now.getTime() - days * DAY)
const hoursAfter = (date, hours) => new Date(date.getTime() + hours * 36e5)

// An artist as the database has it, complete unless overridden
const artist = (overrides = {}) => ({
  name: "Trio",
  bio: LONG_BIO,
  profileImage: PHOTO,
  bannerImage: PHOTO,
  media: [{ type: "image", url: PHOTO }],
  availability: [{ date: dateFromToday(10), timeSlots: [] }],
  createdAt: daysAgo(100),
  ...overrides,
})

// A request received `days` ago, answered after `hours` (or not at all)
const request = ({ days = 20, hours = null, status = "confirmed", ...rest } = {}) => ({
  status,
  createdAt: daysAgo(days),
  answeredAt: hours === null ? undefined : hoursAfter(daysAgo(days), hours),
  date: dateFromToday(30),
  ...rest,
})

// Fills in what search needs about an artist: photo and description
const completeProfile = (performer, overrides = {}) =>
  api()
    .put("/api/performers/profile")
    .set(auth(performer))
    .send({ profileImage: PHOTO, bio: LONG_BIO, ...overrides })

const search = (query = "") => api().get(`/api/performers/search${query}`)
const names = (res) => res.body.items.map((item) => item.name)

describe("The score (utils/ranking.js)", () => {
  it("is higher for a complete artist with free dates, who is ready to book", () => {
    const complete = scorePerformer(artist(), [], now)
    const empty = scorePerformer(artist({ bio: "", profileImage: "", bannerImage: "", media: [], availability: [] }), [], now)
    expect(complete.ready).toBe(true)
    expect(empty.ready).toBe(false)
    expect(complete.score).toBeGreaterThan(empty.score + 10)
  })

  it("isn't ready without a free date in the next 90 days, or without a photo", () => {
    expect(scorePerformer(artist({ availability: [{ date: dateFromToday(120) }] }), [], now).ready).toBe(false)
    expect(scorePerformer(artist({ availability: [dateFromToday(-1)] }), [], now).ready).toBe(false)
    expect(scorePerformer(artist({ profileImage: "" }), [], now).ready).toBe(false)
  })

  it("rewards answering requests fast", () => {
    const fast = scorePerformer(artist(), [request({ hours: 2 }), request({ hours: 3 })], now)
    const slow = scorePerformer(artist(), [request({ hours: 150 }), request({ hours: 160 })], now)
    expect(fast.parts.reliability).toBeGreaterThan(slow.parts.reliability)
  })

  it("doesn't let one quick answer outrank a long record of quick answers", () => {
    const once = scorePerformer(artist(), [request({ hours: 1 })], now)
    const often = scorePerformer(artist(), Array.from({ length: 10 }, () => request({ hours: 1 })), now)
    expect(often.parts.reliability).toBeGreaterThan(once.parts.reliability)
  })

  it("costs points for requests left unanswered and bookings the artist canceled", () => {
    const ignored = [request({ status: "pending", days: 10 }), request({ status: "pending", days: 3, date: dateFromToday(-1) })]
    expect(scorePerformer(artist(), ignored, now).parts.penalty).toBe(-8)
    expect(scorePerformer(artist(), [request({ status: "canceled", canceledBy: "performer", hours: 5 })], now).parts.penalty).toBe(-5)
    // A request that's only two days old isn't ignored yet
    expect(scorePerformer(artist(), [request({ status: "pending", days: 2 })], now).parts.penalty).toBe(0)
  })

  it("gives new artists a boost that fades out after 45 days", () => {
    const boost = (days) => scorePerformer(artist({ createdAt: daysAgo(days) }), [], now).parts.newArtist
    expect(boost(0)).toBe(15)
    expect(boost(20)).toBeGreaterThan(boost(40))
    expect(boost(50)).toBe(0)
  })

  it("counts confirmed bookings, each one adding less", () => {
    const record = (count) =>
      scorePerformer(artist(), Array.from({ length: count }, () => request({ hours: 5 })), now).parts.trackRecord
    expect(record(1)).toBeGreaterThan(record(0))
    expect(record(2) - record(1)).toBeGreaterThan(record(20) - record(19))
    expect(record(40)).toBe(20)
  })
})

describe("The home page's picks (pickFeatured)", () => {
  const candidates = Array.from({ length: 20 }, (_, i) => ({
    _id: `artist${i}`,
    genre: ["Jazz", "Rock", "Pop", "Folk", "DJ"][i % 5],
    ranking: { score: 90 - i * 3 },
  }))

  it("picks six, at most two of a genre, the same all day", () => {
    const picks = pickFeatured(candidates, { day: "2026-12-10" })
    expect(picks).toHaveLength(6)
    const perGenre = picks.reduce((count, a) => ({ ...count, [a.genre]: (count[a.genre] || 0) + 1 }), {})
    expect(Math.max(...Object.values(perGenre))).toBeLessThanOrEqual(2)
    expect(pickFeatured(candidates, { day: "2026-12-10" })).toEqual(picks)
  })

  it("changes from day to day", () => {
    const ids = (day) => pickFeatured(candidates, { day }).map((a) => a._id).join()
    const days = ["2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"]
    expect(days.some((day) => ids(day) !== ids("2026-12-10"))).toBe(true)
  })

  it("still fills the row when everyone plays the same genre", () => {
    const jazzOnly = candidates.slice(0, 8).map((a) => ({ ...a, genre: "Jazz" }))
    expect(pickFeatured(jazzOnly)).toHaveLength(6)
  })
})

describe("Searching artists", () => {
  it("returns cards without contact details or calendars, with a count of free dates", async () => {
    const performer = await createPerformer()
    await createClient()
    const res = await search()
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: 1, page: 1, pageSize: 24, hasMore: false })
    const card = res.body.items[0]
    expect(card._id).toBe(performer.user._id)
    expect(card.freeDates).toBe(2)
    for (const hidden of ["email", "phone", "password", "availability", "ranking", "searchText", "cityKey"]) {
      expect(card[hidden]).toBeUndefined()
    }
  })

  it("lists artists ready to book first", async () => {
    const noPhoto = await createPerformer()
    const ready = await createPerformer()
    await completeProfile(ready)
    expect(names(await search())).toEqual([ready.data.name, noPhoto.data.name])
  })

  it("filters by genre, city however it's spelled, free date and words", async () => {
    const rock = await createUser("performer", { genre: "Rock", location: "Bălți", bio: "Rock clasic și cover-uri" })
    await api()
      .post("/api/performers/availability")
      .set(auth(rock))
      .send({ dates: [{ date: dateFromToday(5), timeSlots: [] }] })
    const jazz = await createPerformer()

    expect(names(await search("?gen=Rock"))).toEqual([rock.data.name])
    expect(names(await search("?oras=balti"))).toEqual([rock.data.name])
    expect(names(await search("?oras=Chisinau"))).toEqual([jazz.data.name])
    expect(names(await search(`?data=${dateFromToday(5)}`))).toEqual([rock.data.name])
    expect(names(await search(`?data=${dateFromToday(10)}`))).toEqual([jazz.data.name])
    expect(names(await search("?q=cover-URI"))).toEqual([rock.data.name])
    expect(names(await search("?q=clasic%20si"))).toEqual([rock.data.name])
    // Every word, in any order
    expect(names(await search("?q=covers%20rock"))).toEqual([])
    expect(names(await search("?q=cover%20rock"))).toEqual([rock.data.name])
    expect(names(await search("?q=(nothing"))).toEqual([])
  })

  it("pages through the results and can list newest first", async () => {
    const created = []
    for (let i = 0; i < 3; i++) created.push(await createPerformer())

    const first = await search("?limit=2&sort=newest")
    expect(first.body).toMatchObject({ total: 3, hasMore: true })
    expect(names(first)).toEqual([created[2].data.name, created[1].data.name])
    const second = await search("?limit=2&page=2&sort=newest")
    expect(second.body.hasMore).toBe(false)
    expect(names(second)).toEqual([created[0].data.name])
  })

  it("refuses parameters out of range", async () => {
    expect((await search("?limit=500")).status).toBe(400)
    expect((await search("?page=0")).status).toBe(400)
    expect((await search("?data=2026-02-30")).status).toBe(400)
    expect((await search("?sort=random")).status).toBe(400)
  })
})

describe("The home page's artists", () => {
  it("shows at most six, all ready to book when there are enough", async () => {
    const ready = []
    for (let i = 0; i < 7; i++) {
      const performer = await createPerformer()
      await completeProfile(performer)
      ready.push(performer.data.name)
    }
    await createPerformer() // no photo

    const res = await api().get("/api/performers/featured")
    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(6)
    expect(res.body.items.every((item) => ready.includes(item.name))).toBe(true)
  })

  it("keeps a busy genre from filling the row", async () => {
    for (const [genre, count] of [["Jazz", 6], ["Rock", 2], ["Pop", 2]]) {
      for (let i = 0; i < count; i++) {
        const performer = await createPerformer()
        // Jazz artists get fuller profiles, so they score higher
        await completeProfile(performer, { genre, ...(genre === "Jazz" ? { bannerImage: PHOTO } : {}) })
      }
    }
    const items = (await api().get("/api/performers/featured")).body.items
    const perGenre = items.reduce((count, item) => ({ ...count, [item.genre]: (count[item.genre] || 0) + 1 }), {})
    expect(perGenre).toEqual({ Jazz: 2, Rock: 2, Pop: 2 })
  })

  it("fills the row with artists who have a photo when few are ready", async () => {
    const ready = await createPerformer()
    await completeProfile(ready)
    const photoOnly = await createUser("performer")
    await completeProfile(photoOnly)
    const nothing = await createUser("performer")

    const names = (await api().get("/api/performers/featured")).body.items.map((item) => item.name)
    expect(names).toEqual([ready.data.name, photoOnly.data.name, nothing.data.name])
  })
})

describe("The filter choices", () => {
  it("lists the genres and cities in use, one entry per city however it's spelled", async () => {
    await createUser("performer", { genre: "Rock", location: "chisinau" })
    await createUser("performer", { genre: "Jazz", location: "Chișinău" })
    await createUser("performer", { genre: "Jazz", location: "Chișinău" })
    await createUser("performer", { genre: "Pop", location: "Bălți" })
    await createClient({ location: "Cahul" })

    const res = await api().get("/api/performers/filters")
    expect(res.body.genres).toEqual(["Jazz", "Pop", "Rock"])
    expect(res.body.cities).toEqual([
      { value: "balti", label: "Bălți" },
      { value: "chisinau", label: "Chișinău" },
    ])
  })
})

describe("Keeping scores current", () => {
  const rankingOf = async (performer) => (await User.findById(performer.user._id).select("+ranking").lean()).ranking

  it("updates an artist's score when they add dates and answer requests", async () => {
    const performer = await createUser("performer")
    await completeProfile(performer)
    expect((await rankingOf(performer)).ready).toBe(false)

    await api()
      .post("/api/performers/availability")
      .set(auth(performer))
      .send({ dates: [{ date: dateFromToday(7), timeSlots: [{ start: "18:00", end: "20:00" }] }] })
    const withDates = await rankingOf(performer)
    expect(withDates.ready).toBe(true)

    const client = await createClient()
    const booking = await book(performer, client, { date: dateFromToday(7) })
    await api().put(`/api/bookings/${booking._id}/status`).set(auth(performer)).send({ status: "confirmed" })
    expect((await rankingOf(performer)).score).toBeGreaterThan(withDates.score)
  })

  it("scores artists saved before scores existed on the next full refresh", async () => {
    const { insertedId } = await User.collection.insertOne({
      name: "Vechi",
      email: "vechi@example.test",
      password: "not-a-real-hash",
      role: "performer",
      location: "Chisinau",
      availability: [dateFromToday(3)],
      createdAt: new Date(),
    })
    resetRankingRefreshClock()
    await search() // starts the refresh in the background
    await emailsSettled()

    const stored = await User.findById(insertedId).select("+ranking +cityKey").lean()
    expect(stored.ranking.score).toBeGreaterThan(0)
    expect(stored.cityKey).toBe("chisinau")
    expect(names(await search("?oras=chisinau"))).toEqual(["Vechi"])
  })
})
