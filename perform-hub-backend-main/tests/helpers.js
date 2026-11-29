import request from "supertest"
import { createApp } from "../app.js"
import Booking from "../models/Booking.js"

// Limits on repeated requests are off here so tests can create many accounts
// quickly; security.test.js tests the limits with an app that has them on
export const app = createApp({ rateLimit: false })
export const api = () => request(app)

export const PASSWORD = "Test-Password-123"
let counter = 0

// YYYY-MM-DD, `days` from today (negative = in the past)
export const dateFromToday = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

// Registers and logs in a user; returns { user, token }
export async function createUser(role = "client", overrides = {}) {
  counter += 1
  const data = {
    name: `${role} ${counter}`,
    email: `${role}${counter}@example.test`,
    password: PASSWORD,
    role,
    location: "Chișinău",
    phone: `+3736000${String(counter).padStart(4, "0")}`,
    ...(role === "performer" ? { genre: "Jazz", bio: "Test performer" } : {}),
    ...overrides,
  }
  const reg = await api().post("/api/auth/register").send(data)
  if (reg.status !== 201) throw new Error(`register failed: ${reg.status} ${JSON.stringify(reg.body)}`)
  const login = await api().post("/api/auth/login").send({ email: data.email, password: data.password })
  if (login.status !== 200) throw new Error(`login failed: ${login.status}`)
  return { user: login.body.user, token: login.body.token, data }
}

export const createClient = (overrides) => createUser("client", overrides)

// Creates a performer who is available on the given dates/slots
export async function createPerformer({ availability } = {}) {
  const performer = await createUser("performer")
  const dates = availability ?? [
    { date: dateFromToday(10), timeSlots: [{ start: "18:00", end: "20:00" }, { start: "20:00", end: "22:00" }] },
    { date: dateFromToday(1), timeSlots: [{ start: "18:00", end: "20:00" }] },
  ]
  const res = await api()
    .post("/api/performers/availability")
    .set("Authorization", `Bearer ${performer.token}`)
    .send({ dates })
  if (res.status !== 200) throw new Error(`availability failed: ${res.status}`)
  return performer
}

export const bookingPayload = (performer, overrides = {}) => ({
  performerId: performer.user._id,
  clientName: "Test Client",
  clientEmail: "client@example.test",
  clientPhone: "+37369000000",
  date: dateFromToday(10),
  timeSlot: { start: "18:00", end: "20:00" },
  eventDetails: "Wedding dinner",
  eventType: "Wedding",
  eventLocation: "Chișinău",
  ...overrides,
})

// Books a slot as `client` through the API; returns the booking
export async function book(performer, client, overrides = {}) {
  const res = await api()
    .post("/api/bookings")
    .set("Authorization", `Bearer ${client.token}`)
    .send(bookingPayload(performer, { clientName: client.data.name, clientEmail: client.data.email, ...overrides }))
  if (res.status !== 201) throw new Error(`booking failed: ${res.status} ${JSON.stringify(res.body)}`)
  return res.body.booking
}

// Inserts a booking straight into the database, like the guest bookings
// that already exist in production (no client account attached)
export const insertGuestBooking = (performer, overrides = {}) =>
  Booking.create({ ...bookingPayload(performer), performer: performer.user._id, status: "pending", ...overrides })

export const auth = (who) => ({ Authorization: `Bearer ${who.token}` })
