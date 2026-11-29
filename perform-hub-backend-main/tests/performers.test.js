import { describe, expect, it } from "vitest"
import { api, auth, createClient, createPerformer, createUser, dateFromToday } from "./helpers.js"

describe("Listing performers", () => {
  it("lists performers only, never clients", async () => {
    const performer = await createPerformer()
    await createClient()
    const res = await api().get("/api/performers")
    expect(res.status).toBe(200)
    expect(res.body.map((p) => p._id)).toEqual([performer.user._id])
  })

  it("never includes password hashes", async () => {
    await createPerformer()
    const res = await api().get("/api/performers")
    expect(res.body[0].password).toBeUndefined()
  })

  it("hides performers' email and phone from the public list", async () => {
    await createPerformer()
    const res = await api().get("/api/performers")
    expect(res.body[0].email).toBeUndefined()
    expect(res.body[0].phone).toBeUndefined()
  })
})

describe("Performer profile", () => {
  it("returns a performer's profile with availability", async () => {
    const performer = await createPerformer()
    const res = await api().get(`/api/performers/${performer.user._id}`)
    expect(res.status).toBe(200)
    expect(res.body.name).toBe(performer.data.name)
    expect(res.body.availability).toHaveLength(2)
  })

  it("hides the performer's email and phone from the public profile", async () => {
    const performer = await createPerformer()
    const res = await api().get(`/api/performers/${performer.user._id}`)
    expect(res.body.email).toBeUndefined()
    expect(res.body.phone).toBeUndefined()
  })

  it("does not return client accounts", async () => {
    const client = await createClient()
    const res = await api().get(`/api/performers/${client.user._id}`)
    expect(res.status).toBe(404)
  })

  it("returns 404 for an ID that doesn't exist", async () => {
    const res = await api().get("/api/performers/0123456789abcdef01234567")
    expect(res.status).toBe(404)
  })

  it("handles a malformed ID without crashing", async () => {
    const res = await api().get("/api/performers/not-an-id")
    expect([400, 404]).toContain(res.status)
  })
})

describe("Updating a profile", () => {
  it("lets a performer update their own profile", async () => {
    const performer = await createPerformer()
    const res = await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({ bio: "New bio", genre: "Rock", location: "Bălți" })
    expect(res.status).toBe(200)
    expect(res.body.user).toMatchObject({ bio: "New bio", genre: "Rock", location: "Bălți" })
  })

  it("requires a login", async () => {
    const res = await api().put("/api/performers/profile").send({ bio: "x" })
    expect(res.status).toBe(401)
  })

  it("ignores attempts to change role, email or password", async () => {
    const performer = await createPerformer()
    await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({ role: "client", email: "hacker@example.test", password: "changed-password" })
    const me = await api().get("/api/auth/me").set(auth(performer))
    expect(me.body.user.role).toBe("performer")
    expect(me.body.user.email).toBe(performer.data.email)
    const login = await api().post("/api/auth/login").send({ email: performer.data.email, password: performer.data.password })
    expect(login.status).toBe(200)
  })

  it("rejects image links that aren't https URLs", async () => {
    const performer = await createPerformer()
    const res = await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({ profileImage: "javascript:alert(1)" })
    expect(res.status).toBe(400)
  })

  it("rejects a bio longer than 500 characters, the limit the forms show", async () => {
    const performer = await createPerformer()
    const res = await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({ bio: "x".repeat(501) })
    expect(res.status).toBe(400)
  })

  it("accepts a bio of exactly 500 characters", async () => {
    const performer = await createPerformer()
    const res = await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({ bio: "x".repeat(500) })
    expect(res.status).toBe(200)
  })

  it("rejects an oversized request with a clear error, not a crash", async () => {
    const performer = await createPerformer()
    const res = await api()
      .put("/api/performers/profile")
      .set(auth(performer))
      .send({ bio: "x".repeat(200_000) })
    expect([400, 413]).toContain(res.status)
  })
})

describe("Setting availability", () => {
  const slot = (start, end) => ({ start, end })

  it("lets a performer set available dates and time slots", async () => {
    const performer = await createUser("performer")
    const res = await api()
      .post("/api/performers/availability")
      .set(auth(performer))
      .send({ dates: [{ date: dateFromToday(5), timeSlots: [slot("18:00", "20:00")] }] })
    expect(res.status).toBe(200)
    expect(res.body.user.availability).toHaveLength(1)
  })

  it("requires a login", async () => {
    const res = await api().post("/api/performers/availability").send({ dates: [] })
    expect(res.status).toBe(401)
  })

  it("is only allowed for performers", async () => {
    const client = await createClient()
    const res = await api()
      .post("/api/performers/availability")
      .set(auth(client))
      .send({ dates: [{ date: dateFromToday(5), timeSlots: [slot("18:00", "20:00")] }] })
    expect(res.status).toBe(403)
  })

  it("rejects dates in the past", async () => {
    const performer = await createUser("performer")
    const res = await api()
      .post("/api/performers/availability")
      .set(auth(performer))
      .send({ dates: [{ date: dateFromToday(-3), timeSlots: [slot("18:00", "20:00")] }] })
    expect(res.status).toBe(400)
  })

  it("rejects a time slot that ends before it starts", async () => {
    const performer = await createUser("performer")
    const res = await api()
      .post("/api/performers/availability")
      .set(auth(performer))
      .send({ dates: [{ date: dateFromToday(5), timeSlots: [slot("22:00", "18:00")] }] })
    expect(res.status).toBe(400)
  })

  it("rejects malformed entries", async () => {
    const performer = await createUser("performer")
    const res = await api()
      .post("/api/performers/availability")
      .set(auth(performer))
      .send({ dates: ["garbage", 42] })
    expect(res.status).toBe(400)
  })
})
