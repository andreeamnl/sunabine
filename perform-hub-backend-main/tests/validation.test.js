import { describe, expect, it } from "vitest"
import { api, auth, bookingPayload, createClient, createPerformer, createUser, dateFromToday, PASSWORD } from "./helpers.js"

describe("Validation errors", () => {
  it("explain which field is wrong", async () => {
    const res = await api()
      .post("/api/auth/register")
      .send({ name: "Ana", email: "not-an-email", password: "short", role: "client" })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe("VALIDATION_ERROR")
    expect(res.body.errors.map((e) => e.field).sort()).toEqual(["email", "password"])
  })
})

describe("What the website's own forms send keeps working", () => {
  it("registration ignores the form's extra confirmPassword field", async () => {
    const res = await api().post("/api/auth/register").send({
      name: "Ana",
      email: "ana@example.test",
      password: PASSWORD,
      confirmPassword: PASSWORD,
      role: "client",
      location: "Chișinău",
      phone: "069123456",
    })
    expect(res.status).toBe(201)
  })

  it("logs in regardless of email letter case", async () => {
    await createUser("client", { email: "ana@example.test" })
    const res = await api().post("/api/auth/login").send({ email: "Ana@Example.TEST", password: PASSWORD })
    expect(res.status).toBe(200)
  })

  it("accepts a booking without event details, which the form doesn't require", async () => {
    const performer = await createPerformer()
    const res = await api()
      .post("/api/bookings")
      .set(auth(await createClient()))
      .send(bookingPayload(performer, { eventDetails: "" }))
    expect(res.status).toBe(201)
  })

  it("saves a profile with Cloudinary media and cleared images, like the dashboard sends", async () => {
    const performer = await createPerformer()
    const res = await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({
        bio: "Bio",
        genre: "Jazz",
        location: "Chișinău",
        phone: "",
        profileImage: null,
        bannerImage: "",
        media: [
          {
            type: "image",
            url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
            public_id: "sample",
          },
        ],
      })
    expect(res.status).toBe(200)
    expect(res.body.user.media).toHaveLength(1)
  })
})

describe("Availability rules", () => {
  it("rejects the same date twice", async () => {
    const performer = await createUser("performer")
    const day = { date: dateFromToday(5), timeSlots: [{ start: "18:00", end: "20:00" }] }
    const res = await api().post("/api/performers/availability").set(auth(performer)).send({ dates: [day, day] })
    expect(res.status).toBe(400)
  })

  it("rejects a date that doesn't exist", async () => {
    const performer = await createUser("performer")
    const res = await api()
      .post("/api/performers/availability")
      .set(auth(performer))
      .send({ dates: [{ date: "2031-02-30", timeSlots: [] }] })
    expect(res.status).toBe(400)
  })
})
