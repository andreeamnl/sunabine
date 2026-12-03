import { afterEach, beforeEach, describe, expect, it } from "vitest"
import Booking from "../models/Booking.js"
import { api, auth, book, createClient, createPerformer } from "./helpers.js"
import { lastWeekStarts } from "../utils/stats.js"

const original = process.env.ADMIN_EMAILS
afterEach(() => {
  if (original === undefined) delete process.env.ADMIN_EMAILS
  else process.env.ADMIN_EMAILS = original
})

const stats = (who) => api().get("/api/stats").set(auth(who))
const setStatus = (who, id, status) => api().put(`/api/bookings/${id}/status`).set(auth(who)).send({ status })

describe("Traction stats", () => {
  let admin
  beforeEach(async () => {
    admin = await createClient()
    process.env.ADMIN_EMAILS = ` other@example.test, ${admin.data.email.toUpperCase()} `
  })

  it("are only for the emails in ADMIN_EMAILS", async () => {
    const someone = await createClient()
    expect((await stats(someone)).status).toBe(403)
    expect((await api().get("/api/stats")).status).toBe(401)
    expect((await stats(admin)).status).toBe(200)
  })

  it("tell the website who is an admin", async () => {
    const someone = await createClient()
    expect((await api().get("/api/auth/me").set(auth(admin))).body.user.isAdmin).toBe(true)
    expect((await api().get("/api/auth/me").set(auth(someone))).body.user.isAdmin).toBe(false)
  })

  it("count accounts, requests and how they turned out", async () => {
    const performer = await createPerformer()
    await createPerformer()
    const client = await createClient()
    const confirmed = await book(performer, client)
    const rejected = await book(performer, client, { timeSlot: { start: "20:00", end: "22:00" } })
    await setStatus(performer, confirmed._id, "confirmed")
    await setStatus(performer, rejected._id, "rejected")

    const { body } = await stats(admin)
    expect(body.totals).toMatchObject({ performers: 2, clients: 2, requests: 2, upcomingConfirmed: 1 })
    expect(body.funnel).toMatchObject({ requests: 2, answered: 2, confirmed: 1, rejected: 1, pending: 0, withdrawn: 0 })
    expect(body.rates.answerRate).toBe(1)
    expect(body.rates.confirmationRate).toBe(0.5)
    expect(body.rates.answerTimesMeasured).toBe(2)
    expect(body.rates.medianAnswerHours).toBeGreaterThanOrEqual(0)
    expect(body.rates.medianAnswerHours).toBeLessThan(0.1)
  })

  it("record when a request was answered", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    expect((await Booking.findById(booking._id)).answeredAt).toBeUndefined()
    await setStatus(performer, booking._id, "confirmed")
    expect((await Booking.findById(booking._id)).answeredAt).toBeInstanceOf(Date)
  })

  it("count a confirmed booking canceled later as confirmed, and a withdrawn request apart", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const kept = await book(performer, client)
    await setStatus(performer, kept._id, "confirmed")
    await api().put(`/api/bookings/${kept._id}/cancel`).set(auth(client))
    const withdrawn = await book(performer, client, { timeSlot: { start: "20:00", end: "22:00" } })
    await api().put(`/api/bookings/${withdrawn._id}/cancel`).set(auth(client))

    const { funnel, rates } = (await stats(admin)).body
    expect(funnel).toMatchObject({ requests: 2, confirmed: 1, withdrawn: 1, answered: 1 })
    expect(rates.answerRate).toBe(1)
  })

  it("show this week's growth in the last slot of the weekly series", async () => {
    await createPerformer()
    const client = await createClient()
    const performer = await createPerformer()
    await book(performer, client)

    const { body } = await stats(admin)
    expect(body.weeks).toHaveLength(12)
    expect(body.perWeek.newPerformers.at(-1)).toBe(2)
    expect(body.perWeek.newClients.at(-1)).toBe(2) // the admin and the client
    expect(body.perWeek.requests.at(-1)).toBe(1)
    expect(body.perWeek.requests.slice(0, -1).every((n) => n === 0)).toBe(true)
  })

  it("group cities however they're spelled", async () => {
    await createPerformer()
    await createPerformer()
    const { cities } = (await stats(admin)).body.breakdowns
    expect(cities).toEqual([{ label: "Chișinău", count: 2 }])
  })

  it("start weeks on Monday, in Moldova time", () => {
    // Sunday 6 Dec 2026, 23:30 in Moldova (21:30 UTC) is still in the week of Monday 30 Nov
    expect(lastWeekStarts(2, new Date("2026-12-06T21:30:00Z"))).toEqual(["2026-11-23", "2026-11-30"])
    // Monday 7 Dec, 00:30 in Moldova (22:30 UTC on Sunday)
    expect(lastWeekStarts(1, new Date("2026-12-06T22:30:00Z"))).toEqual(["2026-12-07"])
  })
})
