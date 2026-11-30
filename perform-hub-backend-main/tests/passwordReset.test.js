import { beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { createApp } from "../app.js"
import User from "../models/User.js"
import { PASSWORD, api, auth, createClient } from "./helpers.js"
import { emailsSettled, outbox } from "../utils/email.js"

const NEW_PASSWORD = "Brand-New-Password-456"

const forgot = (email, call = api) => call().post("/api/auth/forgot-password").send({ email })
const reset = (token, password = NEW_PASSWORD) => api().post("/api/auth/reset-password").send({ token, password })
const login = (email, password) => api().post("/api/auth/login").send({ email, password })

// Asks for a reset link and returns the token from the emailed link
async function requestToken(email) {
  outbox.length = 0
  expect((await forgot(email)).status).toBe(200)
  await emailsSettled()
  const link = outbox.at(-1)?.html.match(/\/reset-password#token=([a-f\d]{64})/)
  return link?.[1]
}

beforeEach(() => {
  outbox.length = 0
})

describe("Forgotten password", () => {
  it("emails a reset link to an existing account", async () => {
    const client = await createClient()
    const token = await requestToken(client.data.email)
    expect(token).toMatch(/^[a-f\d]{64}$/)
    expect(outbox).toHaveLength(1)
    expect(outbox[0].to).toBe(client.data.email)
    expect(outbox[0].subject).toMatch(/Resetează/)
  })

  it("answers the same for an unknown email and sends nothing", async () => {
    const client = await createClient()
    const known = await forgot(client.data.email)
    const unknown = await forgot("nobody-here@example.test")
    expect(unknown.status).toBe(200)
    expect(unknown.body).toEqual(known.body)
    await emailsSettled()
    expect(outbox.filter((e) => e.to === "nobody-here@example.test")).toHaveLength(0)
  })

  it("finds the account however the email is capitalized", async () => {
    const client = await createClient()
    expect(await requestToken(client.data.email.toUpperCase())).toMatch(/^[a-f\d]{64}$/)
  })

  it("stores only a hash of the link's token, never the token itself", async () => {
    const client = await createClient()
    const token = await requestToken(client.data.email)
    const stored = await User.findOne({ email: client.data.email }).select("+passwordResetTokenHash").lean()
    expect(stored.passwordResetTokenHash).toBeDefined()
    expect(stored.passwordResetTokenHash).not.toBe(token)
    expect(JSON.stringify(stored)).not.toContain(token)
  })

  it("never shows reset details in the API's user data", async () => {
    const client = await createClient()
    await requestToken(client.data.email)
    const me = await api().get("/api/auth/me").set(auth(client))
    expect(JSON.stringify(me.body)).not.toMatch(/passwordReset|passwordChangedAt/)
  })
})

describe("Choosing a new password with the link", () => {
  it("changes the password: the new one works, the old one doesn't", async () => {
    const client = await createClient()
    const token = await requestToken(client.data.email)
    const res = await reset(token)
    expect(res.status).toBe(200)
    expect((await login(client.data.email, NEW_PASSWORD)).status).toBe(200)
    expect((await login(client.data.email, PASSWORD)).status).toBe(400)
  })

  it("works only once", async () => {
    const client = await createClient()
    const token = await requestToken(client.data.email)
    expect((await reset(token)).status).toBe(200)
    const again = await reset(token, "Another-Password-789")
    expect(again.status).toBe(400)
    expect(again.body.code).toBe("RESET_LINK_INVALID")
  })

  it("stops working after an hour", async () => {
    const client = await createClient()
    const token = await requestToken(client.data.email)
    await User.updateOne({ email: client.data.email }, { $set: { passwordResetExpires: new Date(Date.now() - 1000) } })
    const res = await reset(token)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe("RESET_LINK_INVALID")
  })

  it("only the newest link works", async () => {
    const client = await createClient()
    const first = await requestToken(client.data.email)
    const second = await requestToken(client.data.email)
    expect((await reset(first)).status).toBe(400)
    expect((await reset(second)).status).toBe(200)
  })

  it("rejects made-up links and short passwords", async () => {
    const client = await createClient()
    expect((await reset("a".repeat(64))).body.code).toBe("RESET_LINK_INVALID")
    expect((await reset("not-a-token")).status).toBe(400)
    const token = await requestToken(client.data.email)
    const short = await reset(token, "short")
    expect(short.status).toBe(400)
    expect(short.body.code).toBe("VALIDATION_ERROR")
  })

  it("signs out every earlier login and keeps new ones working", async () => {
    const client = await createClient()
    expect((await api().get("/api/auth/me").set(auth(client))).status).toBe(200)

    // Tokens carry their creation time in whole seconds
    await new Promise((resolve) => setTimeout(resolve, 1100))
    const token = await requestToken(client.data.email)
    expect((await reset(token)).status).toBe(200)

    expect((await api().get("/api/auth/me").set(auth(client))).status).toBe(403)
    const fresh = await login(client.data.email, NEW_PASSWORD)
    expect((await api().get("/api/auth/me").set("Authorization", `Bearer ${fresh.body.token}`)).status).toBe(200)
  })

  it("emails the owner that the password was changed", async () => {
    const client = await createClient()
    const token = await requestToken(client.data.email)
    outbox.length = 0
    await reset(token)
    await emailsSettled()
    expect(outbox).toHaveLength(1)
    expect(outbox[0].to).toBe(client.data.email)
    expect(outbox[0].subject).toMatch(/a fost schimbată/)
  })
})

describe("Limits on reset emails", () => {
  it("sends at most 3 reset emails an hour to the same address", async () => {
    const app = createApp()
    const call = () => request(app)
    const client = await createClient()
    const statuses = []
    for (let i = 0; i < 4; i++) statuses.push((await forgot(client.data.email, call)).status)
    expect(statuses).toEqual([200, 200, 200, 429])
  })
})
