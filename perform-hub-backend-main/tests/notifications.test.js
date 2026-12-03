import { describe, expect, it } from "vitest"
import Notification from "../models/Notification.js"
import { api, auth, book, createClient, createPerformer } from "./helpers.js"
import { emailsSettled } from "../utils/email.js"

const list = async (who) => {
  await emailsSettled() // notifications are saved right after the response, with the emails
  return api().get("/api/notifications").set(auth(who))
}
const count = async (who) => {
  await emailsSettled()
  return (await api().get("/api/notifications/unread-count").set(auth(who))).body.unread
}
const setStatus = (who, id, status) => api().put(`/api/bookings/${id}/status`).set(auth(who)).send({ status })
const cancel = (who, id, body = {}) => api().put(`/api/bookings/${id}/cancel`).set(auth(who)).send(body)

describe("Notifications on the website", () => {
  it("tell the performer about a new request, with who sent it and for when", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)

    const res = await list(performer)
    expect(res.status).toBe(200)
    expect(res.body.unread).toBe(1)
    expect(res.body.items[0]).toMatchObject({
      type: "requested",
      read: false,
      booking: { id: booking._id, date: booking.date, clientName: client.data.name },
    })
    expect(await count(client)).toBe(0)
  })

  it("tell the client about the answer, with the performer's name", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")

    const res = await list(client)
    expect(res.body.unread).toBe(1)
    expect(res.body.items[0]).toMatchObject({ type: "confirmed", booking: { performerName: performer.data.name } })
  })

  it("tell the other side about cancellations", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const first = await book(performer, client)
    await cancel(client, first._id)
    expect((await list(performer)).body.items.map((n) => n.type)).toEqual(["canceledByClient", "requested"])

    const second = await book(performer, client, { timeSlot: { start: "20:00", end: "22:00" } })
    await setStatus(performer, second._id, "confirmed")
    await cancel(performer, second._id, { reason: "Boală" })
    expect((await list(client)).body.items.map((n) => n.type)).toEqual(["canceledByPerformer", "confirmed"])
  })

  it("clear the badge once read", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    await book(performer, client)
    expect(await count(performer)).toBe(1)

    const res = await api().post("/api/notifications/read").set(auth(performer))
    expect(res.body.unread).toBe(0)
    expect(await count(performer)).toBe(0)
    expect((await list(performer)).body.items[0].read).toBe(true)
  })

  it("are private: each person sees only their own, and only when logged in", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const stranger = await createClient()
    await book(performer, client)

    expect((await list(stranger)).body).toEqual({ unread: 0, items: [] })
    await api().post("/api/notifications/read").set(auth(stranger))
    expect(await count(performer)).toBe(1)
    expect((await api().get("/api/notifications")).status).toBe(401)
  })

  it("are deleted with the account", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    await book(performer, client)
    await emailsSettled()
    await api().delete("/api/auth/me").set(auth(performer)).send({ password: performer.data.password })
    await emailsSettled()
    expect(await Notification.countDocuments({ user: performer.user._id })).toBe(0)
  })

  it("delete themselves after 90 days", async () => {
    const indexes = await Notification.collection.indexes()
    const expiry = indexes.find((index) => index.expireAfterSeconds !== undefined)
    expect(expiry).toMatchObject({ key: { createdAt: 1 }, expireAfterSeconds: 90 * 24 * 60 * 60 })
  })
})
