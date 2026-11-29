import { describe, expect, it } from "vitest"
import User from "../models/User.js"
import { api, auth, createClient, PASSWORD } from "./helpers.js"

const newUser = (overrides = {}) => ({
  name: "Ana",
  email: "ana@example.test",
  password: PASSWORD,
  role: "client",
  ...overrides,
})

describe("Registration", () => {
  it("registers a client", async () => {
    const res = await api().post("/api/auth/register").send(newUser())
    expect(res.status).toBe(201)
  })

  it("registers a performer", async () => {
    const res = await api()
      .post("/api/auth/register")
      .send(newUser({ role: "performer", genre: "Jazz", location: "Chișinău" }))
    expect(res.status).toBe(201)
  })

  it("stores passwords hashed, never in plain text", async () => {
    await api().post("/api/auth/register").send(newUser())
    const stored = await User.findOne({ email: "ana@example.test" })
    expect(stored.password).not.toBe(PASSWORD)
    expect(stored.password).toMatch(/^\$2[aby]\$/) // bcrypt hash
  })

  it("rejects an email that is already registered, in any letter case", async () => {
    await api().post("/api/auth/register").send(newUser())
    const res = await api().post("/api/auth/register").send(newUser({ email: "ANA@Example.test" }))
    expect(res.status).toBe(400)
  })

  it("rejects an invalid email address [piece 4]", async () => {
    const res = await api().post("/api/auth/register").send(newUser({ email: "not-an-email" }))
    expect(res.status).toBe(400)
  })

  it("rejects a password shorter than 8 characters [piece 4]", async () => {
    const res = await api().post("/api/auth/register").send(newUser({ password: "1234567" }))
    expect(res.status).toBe(400)
  })

  it("rejects an unknown role [piece 4]", async () => {
    const res = await api().post("/api/auth/register").send(newUser({ role: "admin" }))
    expect(res.status).toBe(400)
  })

  it("rejects a registration with no name [piece 4]", async () => {
    const res = await api().post("/api/auth/register").send(newUser({ name: undefined }))
    expect(res.status).toBe(400)
  })
})

describe("Login", () => {
  it("returns a token and the user, without the password hash", async () => {
    await api().post("/api/auth/register").send(newUser())
    const res = await api().post("/api/auth/login").send({ email: "ana@example.test", password: PASSWORD })
    expect(res.status).toBe(200)
    expect(res.body.token).toEqual(expect.any(String))
    expect(res.body.user.email).toBe("ana@example.test")
    expect(res.body.user.password).toBeUndefined()
  })

  it("rejects a wrong password", async () => {
    await api().post("/api/auth/register").send(newUser())
    const res = await api().post("/api/auth/login").send({ email: "ana@example.test", password: "Wrong-Password-1" })
    expect([400, 401]).toContain(res.status)
  })

  it("gives the same answer for an unknown email as for a wrong password", async () => {
    await api().post("/api/auth/register").send(newUser())
    const wrongPassword = await api()
      .post("/api/auth/login")
      .send({ email: "ana@example.test", password: "Wrong-Password-1" })
    const unknownEmail = await api()
      .post("/api/auth/login")
      .send({ email: "nobody@example.test", password: "Wrong-Password-1" })
    expect(unknownEmail.status).toBe(wrongPassword.status)
    expect(unknownEmail.body.message).toBe(wrongPassword.body.message)
  })

  it("clears the login cookie on logout", async () => {
    const res = await api().post("/api/auth/logout")
    expect(res.status).toBe(200)
    expect(res.headers["set-cookie"]?.join(";")).toMatch(/token=;/)
  })
})

describe("Current user (/api/auth/me)", () => {
  it("returns the logged-in user", async () => {
    const client = await createClient()
    const res = await api().get("/api/auth/me").set(auth(client))
    expect(res.status).toBe(200)
    expect(res.body.user._id).toBe(client.user._id)
  })

  it("requires a login", async () => {
    const res = await api().get("/api/auth/me")
    expect(res.status).toBe(401)
  })

  it("rejects a forged token", async () => {
    const res = await api().get("/api/auth/me").set("Authorization", "Bearer not.a.real.token")
    expect([401, 403]).toContain(res.status)
  })

  it("does not accept the token in the URL [piece 3]", async () => {
    const client = await createClient()
    const res = await api().get(`/api/auth/me?token=${client.token}`)
    expect(res.status).toBe(401)
  })
})
