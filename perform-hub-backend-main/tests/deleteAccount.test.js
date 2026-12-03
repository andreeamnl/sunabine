import { beforeEach, describe, expect, it } from "vitest"
import Booking from "../models/Booking.js"
import User from "../models/User.js"
import { PASSWORD, api, auth, book, createClient, createPerformer, dateFromToday } from "./helpers.js"
import { emailsSettled, outbox } from "../utils/email.js"
import { DELETED_CLIENT } from "../utils/deleteAccount.js"

const deleteAccount = (who, password = PASSWORD) => api().delete("/api/auth/me").set(auth(who)).send({ password })
const setStatus = (who, bookingId, status) =>
  api().put(`/api/bookings/${bookingId}/status`).set(auth(who)).send({ status })

beforeEach(() => {
  outbox.length = 0
})

describe("Deleting an account", () => {
  it("needs the current password", async () => {
    const client = await createClient()
    const res = await deleteAccount(client, "Wrong-password-1")
    expect(res.status).toBe(400)
    expect(res.body.code).toBe("PASSWORD_INCORRECT")
    expect(await User.countDocuments({ email: client.data.email })).toBe(1)
    expect((await api().delete("/api/auth/me").set(auth(client)).send({})).status).toBe(400)
  })

  it("needs to be logged in", async () => {
    expect((await api().delete("/api/auth/me").send({ password: PASSWORD })).status).toBe(401)
  })

  it("deletes the account, ends its logins and emails a confirmation", async () => {
    const client = await createClient()
    const res = await deleteAccount(client)
    expect(res.status).toBe(200)

    expect(await User.countDocuments({ email: client.data.email })).toBe(0)
    expect((await api().get("/api/auth/me").set(auth(client))).status).toBe(401)
    expect((await api().post("/api/auth/login").send({ email: client.data.email, password: PASSWORD })).status).toBe(400)

    await emailsSettled()
    expect(outbox.map((e) => [e.to, e.subject])).toEqual([[client.data.email, expect.stringMatching(/a fost șters/)]])
  })

  it("removes a performer from the public listing", async () => {
    const performer = await createPerformer()
    expect((await deleteAccount(performer)).status).toBe(200)
    const list = await api().get("/api/performers")
    expect(JSON.stringify(list.body)).not.toContain(performer.user._id)
    expect((await api().get(`/api/performers/${performer.user._id}`)).status).toBe(404)
  })

  it("is refused while a confirmed booking is still to come, changing nothing", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")

    for (const who of [client, performer]) {
      const res = await deleteAccount(who)
      expect(res.status).toBe(409)
      expect(res.body.code).toBe("ACTIVE_BOOKINGS")
    }
    expect(await User.countDocuments({ _id: { $in: [client.user._id, performer.user._id] } })).toBe(2)
    expect((await Booking.findById(booking._id)).status).toBe("confirmed")
  })

  it("is allowed once the confirmed event has passed", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")
    await Booking.updateOne({ _id: booking._id }, { $set: { date: dateFromToday(-3) } })
    expect((await deleteAccount(client)).status).toBe(200)
  })

  it("withdraws a client's waiting requests and tells the performer", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await emailsSettled()
    outbox.length = 0

    const res = await deleteAccount(client)
    expect(res.body.withdrawn).toBe(1)
    const after = await Booking.findById(booking._id)
    expect(after.status).toBe("canceled")
    expect(after.canceledBy).toBe("client")

    await emailsSettled()
    const toPerformer = outbox.find((e) => e.to === performer.data.email)
    expect(toPerformer.subject).toMatch(/Rezervare anulată/)
  })

  it("declines a performer's waiting requests and tells the clients", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await emailsSettled()
    outbox.length = 0

    expect((await deleteAccount(performer)).status).toBe(200)
    expect((await Booking.findById(booking._id)).status).toBe("rejected")

    await emailsSettled()
    const toClient = outbox.find((e) => e.to === client.data.email)
    expect(toClient.subject).toMatch(/nu este disponibil/)
    expect(toClient.html).toContain(performer.data.name)

    // The client still sees the booking, without the performer's details
    const list = await api().get("/api/bookings/client").set(auth(client))
    expect(list.status).toBe(200)
    expect(list.body[0].performer).toBeNull()
  })

  it("removes the client's name, contact details and messages from their bookings", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client, { message: "Vă rog sunați după ora 18", eventLocation: "Str. Florilor 7" })
    await setStatus(performer, booking._id, "rejected")
    expect((await deleteAccount(client)).status).toBe(200)

    const stored = await Booking.findById(booking._id).lean()
    expect(stored).toMatchObject({ ...DELETED_CLIENT, clientAccountDeleted: true })
    expect(stored.client).toBeUndefined()
    expect(stored.message).toBeUndefined()
    expect(JSON.stringify(stored)).not.toMatch(new RegExp(`${client.data.email}|${client.data.phone.replace("+", "\\+")}|Florilor`))

    // The performer's history still lists it
    const list = await api().get("/api/bookings/performer").set(auth(performer))
    expect(list.body).toHaveLength(1)
    expect(list.body[0].clientName).toBe("Cont șters")
  })

  it("never emails the placeholder address left in deleted clients' bookings", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")
    await Booking.updateOne({ _id: booking._id }, { $set: { date: dateFromToday(-3) } })
    await deleteAccount(client)
    await emailsSettled()
    outbox.length = 0

    // The performer cancels that (past) booking afterwards
    await api().put(`/api/bookings/${booking._id}/cancel`).set(auth(performer)).send({ reason: "Test" })
    await emailsSettled()
    expect(outbox.filter((e) => e.to === DELETED_CLIENT.clientEmail)).toHaveLength(0)
  })
})
