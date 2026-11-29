import { describe, expect, it } from "vitest"
import User from "../models/User.js"
import {
  api,
  auth,
  book,
  bookingPayload,
  createClient,
  createPerformer,
  dateFromToday,
  insertGuestBooking,
} from "./helpers.js"

const CONFLICT = [400, 409] // either is acceptable for "not allowed in this state"

const setStatus = (who, bookingId, status, extra = {}) =>
  api().put(`/api/bookings/${bookingId}/status`).set(auth(who)).send({ status, ...extra })
const cancel = (who, bookingId, body = {}) => api().put(`/api/bookings/${bookingId}/cancel`).set(auth(who)).send(body)

describe("Creating a booking", () => {
  it("lets a client book an open slot; the booking starts as pending", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const res = await api().post("/api/bookings").set(auth(client)).send(bookingPayload(performer))
    expect(res.status).toBe(201)
    expect(res.body.booking.status).toBe("pending")
    expect(res.body.booking.client).toBe(client.user._id)
  })

  it("requires a login", async () => {
    const performer = await createPerformer()
    const res = await api().post("/api/bookings").send(bookingPayload(performer))
    expect(res.status).toBe(401)
  })

  it("rejects a date the performer isn't available", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const res = await api()
      .post("/api/bookings")
      .set(auth(client))
      .send(bookingPayload(performer, { date: dateFromToday(30) }))
    expect(res.status).toBe(400)
  })

  it("rejects a time slot the performer didn't offer", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const res = await api()
      .post("/api/bookings")
      .set(auth(client))
      .send(bookingPayload(performer, { timeSlot: { start: "09:00", end: "10:00" } }))
    expect(res.status).toBe(400)
  })

  it("doesn't allow the same slot to be booked twice", async () => {
    const performer = await createPerformer()
    await book(performer, await createClient())
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send(bookingPayload(performer))
    expect(CONFLICT).toContain(res.status)
  })

  it("frees the slot again once a booking is rejected", async () => {
    const performer = await createPerformer()
    const first = await book(performer, await createClient())
    await setStatus(performer, first._id, "rejected")
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send(bookingPayload(performer))
    expect(res.status).toBe(201)
  })

  it("reports a booked slot as unavailable", async () => {
    const performer = await createPerformer()
    await book(performer, await createClient())
    const res = await api().get("/api/bookings/availability").query({
      performerId: performer.user._id,
      date: dateFromToday(10),
      startTime: "18:00",
      endTime: "20:00",
    })
    expect(res.body.available).toBe(false)
  })

  it("doesn't let a performer book themselves", async () => {
    const performer = await createPerformer()
    const res = await api().post("/api/bookings").set(auth(performer)).send(bookingPayload(performer))
    expect(res.status).toBe(400)
  })

  it("can only book performers, not client accounts", async () => {
    const otherClient = await createClient()
    const client = await createClient()
    const res = await api()
      .post("/api/bookings")
      .set(auth(client))
      .send(bookingPayload(otherClient))
    expect([400, 404]).toContain(res.status)
  })

  it("rejects a date in the past [piece 4]", async () => {
    const performer = await createPerformer()
    // Old availability can exist in the database even after validation is added
    await User.updateOne(
      { _id: performer.user._id },
      { availability: [{ date: dateFromToday(-5), timeSlots: [{ start: "18:00", end: "20:00" }] }] },
    )
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send(bookingPayload(performer, { date: dateFromToday(-5) }))
    expect(res.status).toBe(400)
  })

  it("rejects a booking with missing details [piece 4]", async () => {
    const performer = await createPerformer()
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send({ performerId: performer.user._id, date: dateFromToday(10) })
    expect(res.status).toBe(400)
  })

  it("rejects an invalid contact email [piece 4]", async () => {
    const performer = await createPerformer()
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send(bookingPayload(performer, { clientEmail: "not-an-email" }))
    expect(res.status).toBe(400)
  })

  it("handles a malformed performer ID without crashing [piece 4]", async () => {
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send(bookingPayload({ user: { _id: "not-an-id" } }))
    expect([400, 404]).toContain(res.status)
  })
})

describe("Viewing bookings", () => {
  it("shows a performer the bookings they received", async () => {
    const performer = await createPerformer()
    await book(performer, await createClient())
    const res = await api().get("/api/bookings/performer").set(auth(performer))
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
  })

  it("shows a client only their own bookings", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    await book(performer, client)
    await book(performer, await createClient(), { timeSlot: { start: "20:00", end: "22:00" } })
    const res = await api().get("/api/bookings/client").set(auth(client))
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
  })

  it("doesn't let a client read a performer's booking list", async () => {
    const res = await api().get("/api/bookings/performer").set(auth(await createClient()))
    expect(res.status).toBe(403)
  })

  it("hides the performer's email and phone while a booking is pending", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    await book(performer, client)
    const res = await api().get("/api/bookings/client").set(auth(client))
    expect(res.body[0].performer.email).toBeUndefined()
    expect(res.body[0].performer.phone).toBeUndefined()
  })

  it("shows the performer's email and phone once the booking is confirmed", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")
    const res = await api().get("/api/bookings/client").set(auth(client))
    expect(res.body[0].performer.email).toBe(performer.data.email)
    expect(res.body[0].performer.phone).toBe(performer.data.phone)
  })
})

describe("Confirming and rejecting", () => {
  it("lets the performer confirm a pending booking", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    const res = await setStatus(performer, booking._id, "confirmed")
    expect(res.status).toBe(200)
    expect(res.body.booking.status).toBe("confirmed")
  })

  it("lets the performer reject a pending booking", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    const res = await setStatus(performer, booking._id, "rejected")
    expect(res.status).toBe(200)
  })

  it("doesn't let the client change the status", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    const res = await setStatus(client, booking._id, "confirmed")
    expect(res.status).toBe(403)
  })

  it("doesn't let another performer change the status", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    const res = await setStatus(await createPerformer(), booking._id, "confirmed")
    expect(res.status).toBe(403)
  })

  it("doesn't allow a confirmed booking to go back to pending", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    await setStatus(performer, booking._id, "confirmed")
    const res = await setStatus(performer, booking._id, "pending")
    expect(CONFLICT).toContain(res.status)
  })

  it("doesn't allow confirming a booking the client canceled", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await cancel(client, booking._id)
    const res = await setStatus(performer, booking._id, "confirmed")
    expect(CONFLICT).toContain(res.status)
  })

  it("doesn't allow confirming a rejected booking", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    await setStatus(performer, booking._id, "rejected")
    const res = await setStatus(performer, booking._id, "confirmed")
    expect(CONFLICT).toContain(res.status)
  })

  it("doesn't allow canceling through the status route, which skips the reason", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    await setStatus(performer, booking._id, "confirmed")
    const res = await setStatus(performer, booking._id, "canceled")
    expect(CONFLICT).toContain(res.status)
  })
})

describe("Cancelling", () => {
  it("lets a client cancel their pending booking more than 48 hours ahead", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    const res = await cancel(client, booking._id)
    expect(res.status).toBe(200)
    expect(res.body.booking.status).toBe("canceled")
  })

  it("lets a client cancel their confirmed booking more than 48 hours ahead", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")
    const res = await cancel(client, booking._id)
    expect(res.status).toBe(200)
  })

  it("doesn't let a client cancel less than 48 hours before the event", async () => {
    const performer = await createPerformer() // also available tomorrow
    const client = await createClient()
    const booking = await book(performer, client, { date: dateFromToday(1) })
    const res = await cancel(client, booking._id)
    expect(CONFLICT).toContain(res.status)
  })

  it("doesn't let a client cancel someone else's booking", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    const res = await cancel(await createClient(), booking._id)
    expect(res.status).toBe(403)
  })

  it("doesn't let a random user cancel an old guest booking", async () => {
    const performer = await createPerformer()
    const guestBooking = await insertGuestBooking(performer)
    const res = await cancel(await createClient(), guestBooking._id)
    expect(res.status).toBe(403)
  })

  it("lets the performer cancel a confirmed booking with a reason", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    await setStatus(performer, booking._id, "confirmed")
    const res = await cancel(performer, booking._id, { reason: "Illness in the band" })
    expect(res.status).toBe(200)
    expect(res.body.booking.status).toBe("canceled")
    expect(res.body.booking.cancellationReason).toBe("Illness in the band")
  })

  it("makes the performer reject a pending booking rather than cancel it", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    const res = await cancel(performer, booking._id, { reason: "Busy" })
    expect(CONFLICT).toContain(res.status)
  })

  it("records who canceled and when", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    const res = await cancel(client, booking._id)
    expect(res.body.booking.canceledBy).toBe("client")
    expect(new Date(res.body.booking.canceledAt).getTime()).toBeGreaterThan(Date.now() - 60_000)
  })

  it("requires the performer to give a reason", async () => {
    const performer = await createPerformer()
    const booking = await book(performer, await createClient())
    await setStatus(performer, booking._id, "confirmed")
    const res = await cancel(performer, booking._id)
    expect(res.status).toBe(400)
  })

  it("doesn't cancel a booking that is already canceled or rejected", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "rejected")
    const res = await cancel(client, booking._id)
    expect(CONFLICT).toContain(res.status)
  })
})
