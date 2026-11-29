import { afterEach, describe, expect, it } from "vitest"
import request from "supertest"
import { createApp } from "../app.js"
import { checkJwtSecret, jwtSecret } from "../utils/secrets.js"
import { redact } from "../utils/log.js"
import { api, createClient, PASSWORD } from "./helpers.js"

// The shared test app has the limits off; these tests use apps with them on.
// Each test builds its own, so counters never carry over between tests.
const limitedApi = () => {
  const app = createApp()
  return () => request(app)
}

const login = (call, email, password) => call().post("/api/auth/login").send({ email, password })

describe("Security headers", () => {
  it("sends standard security headers and hides the server technology", async () => {
    const res = await api().get("/")
    expect(res.headers["x-content-type-options"]).toBe("nosniff")
    expect(res.headers["x-frame-options"]).toBeDefined()
    expect(res.headers["x-powered-by"]).toBeUndefined()
  })
})

describe("Limits on repeated logins", () => {
  it("blocks an account after 10 wrong passwords in a row", async () => {
    const call = limitedApi()
    const client = await createClient()
    const statuses = []
    for (let i = 0; i < 11; i++) statuses.push((await login(call, client.data.email, `Wrong-${i}`)).status)
    expect(statuses.slice(0, 10).every((s) => s === 400)).toBe(true)
    expect(statuses[10]).toBe(429)
    const blocked = await login(call, client.data.email, "Wrong-again")
    expect(blocked.body.code).toBe("TOO_MANY_REQUESTS")
    expect(blocked.headers["retry-after"]).toBeDefined()
  })

  it("counts the same account however its email is capitalized", async () => {
    const call = limitedApi()
    const client = await createClient()
    for (let i = 0; i < 10; i++) await login(call, client.data.email.toUpperCase(), `Wrong-${i}`)
    expect((await login(call, client.data.email, "Wrong")).status).toBe(429)
  })

  it("keeps other accounts able to log in", async () => {
    const call = limitedApi()
    const victim = await createClient()
    const other = await createClient()
    for (let i = 0; i < 11; i++) await login(call, victim.data.email, `Wrong-${i}`)
    expect((await login(call, other.data.email, PASSWORD)).status).toBe(200)
  })

  it("doesn't count successful logins", async () => {
    const call = limitedApi()
    const client = await createClient()
    const statuses = []
    for (let i = 0; i < 15; i++) statuses.push((await login(call, client.data.email, PASSWORD)).status)
    expect(statuses.every((s) => s === 200)).toBe(true)
  })
})

describe("Limits on repeated sign-ups", () => {
  const signUp = (call, n, ip) => {
    const req = call().post("/api/auth/register")
    if (ip) req.set("CF-Connecting-IP", ip)
    return req.send({ name: `Spam ${n}`, email: `spam${n}-${ip || "x"}@example.test`, password: PASSWORD })
  }

  it("blocks the 11th sign-up from the same visitor within an hour", async () => {
    const call = limitedApi()
    const statuses = []
    for (let i = 0; i < 11; i++) statuses.push((await signUp(call, i)).status)
    expect(statuses.slice(0, 10).every((s) => s === 201)).toBe(true)
    expect(statuses[10]).toBe(429)
  })

  it("tells visitors apart by the real IP Cloudflare reports", async () => {
    const call = limitedApi()
    for (let i = 0; i < 10; i++) await signUp(call, i, "203.0.113.10")
    expect((await signUp(call, 99, "203.0.113.10")).status).toBe(429)
    expect((await signUp(call, 100, "198.51.100.20")).status).toBe(201)
  })
})

describe("Login secret", () => {
  const original = process.env.JWT_SECRET
  afterEach(() => {
    process.env.JWT_SECRET = original
  })

  it("has no fallback: signing fails without a configured secret", () => {
    delete process.env.JWT_SECRET
    expect(() => jwtSecret()).toThrow(/JWT_SECRET/)
    expect(checkJwtSecret()).toBe("missing")
  })

  it("warns about short secrets and accepts long ones", () => {
    expect(checkJwtSecret("short-secret")).toBe("short")
    expect(checkJwtSecret("x".repeat(64))).toBeNull()
  })
})

describe("Errors", () => {
  it("answers malformed JSON with 400, not a server error", async () => {
    const res = await api().post("/api/auth/login").set("Content-Type", "application/json").send("{ not json")
    expect(res.status).toBe(400)
  })

  it("never sends stack traces to the browser", async () => {
    const res = await api().post("/api/auth/login").set("Content-Type", "application/json").send("{ not json")
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js:\d+/)
  })

  it("masks email addresses and phone numbers in server logs", () => {
    const line = redact('E11000 duplicate key error dup key: { email: "ana@example.test" } phone +373 69 123 456')
    expect(line).not.toMatch(/ana@example\.test|69 123 456/)
    expect(line).toContain("[email]")
    expect(line).toContain("[phone]")
  })
})
