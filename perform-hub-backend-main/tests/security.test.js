import { describe, expect, it } from "vitest"
import { api, createClient } from "./helpers.js"

describe("Security basics", () => {
  it("sends standard security headers and hides the server technology [piece 5]", async () => {
    const res = await api().get("/")
    expect(res.headers["x-content-type-options"]).toBe("nosniff")
    expect(res.headers["x-powered-by"]).toBeUndefined()
  })

  it("slows down repeated failed logins [piece 5]", async () => {
    const client = await createClient()
    const statuses = []
    for (let i = 0; i < 30; i++) {
      const res = await api().post("/api/auth/login").send({ email: client.data.email, password: `Wrong-${i}` })
      statuses.push(res.status)
    }
    expect(statuses).toContain(429)
  })

  it("answers malformed JSON with 400, not a server error [piece 4]", async () => {
    const res = await api().post("/api/auth/login").set("Content-Type", "application/json").send("{ not json")
    expect(res.status).toBe(400)
  })

  it("never sends stack traces to the browser", async () => {
    const res = await api().post("/api/auth/login").set("Content-Type", "application/json").send("{ not json")
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js:\d+/)
  })
})
