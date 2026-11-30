import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { api, auth, book, createClient, createPerformer, dateFromToday } from "./helpers.js"
import { DEFAULT_FROM, emailsSettled, outbox, sendEmail } from "../utils/email.js"
import { escapeHtml } from "../emails/bookingEmails.js"

const setStatus = (who, bookingId, status) =>
  api().put(`/api/bookings/${bookingId}/status`).set(auth(who)).send({ status })
const cancel = (who, bookingId, body = {}) => api().put(`/api/bookings/${bookingId}/cancel`).set(auth(who)).send(body)

// Emails go out after the response; wait for them, then read what was "sent"
const sent = async () => {
  await emailsSettled()
  return [...outbox]
}

beforeEach(() => {
  outbox.length = 0
})

describe("Booking emails", () => {
  it("tells the performer about a new request and confirms to the client that it was sent", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    await book(performer, client, { message: "Ne căsătorim!" })

    const emails = await sent()
    expect(emails).toHaveLength(2)
    const toPerformer = emails.find((e) => e.to === performer.data.email)
    const toClient = emails.find((e) => e.to === client.data.email)
    expect(toPerformer.subject).toMatch(/Cerere nouă de rezervare/)
    expect(toPerformer.html).toContain("Ne căsătorim!")
    expect(toPerformer.html).toContain("/dashboard")
    expect(toPerformer.replyTo).toBe(client.data.email)
    expect(toClient.subject).toMatch(/a fost trimisă/)
    expect(toClient.text).toContain("Nuntă")
  })

  it("doesn't reveal the performer's phone or email before the booking is confirmed", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    expect((await setStatus(performer, booking._id, "rejected")).status).toBe(200)

    const toClient = (await sent()).filter((e) => e.to === client.data.email)
    expect(toClient.map((e) => e.subject)).toEqual([
      expect.stringMatching(/a fost trimisă/),
      expect.stringMatching(/nu este disponibil/),
    ])
    for (const email of toClient) {
      expect(email.html).not.toContain(performer.data.phone)
      expect(email.html).not.toContain(performer.data.email)
      expect(email.replyTo).toBeUndefined()
    }
  })

  it("sends the performer's contact details to the client once confirmed", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await emailsSettled()
    outbox.length = 0

    expect((await setStatus(performer, booking._id, "confirmed")).status).toBe(200)
    const [email] = await sent()
    expect(email.to).toBe(client.data.email)
    expect(email.subject).toMatch(/a confirmat rezervarea/)
    expect(email.html).toContain(performer.data.phone)
    expect(email.replyTo).toBe(performer.data.email)
  })

  it("tells the performer when the client cancels", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client, { date: dateFromToday(10) })
    await emailsSettled()
    outbox.length = 0

    expect((await cancel(client, booking._id)).status).toBe(200)
    const [email] = await sent()
    expect(email.to).toBe(performer.data.email)
    expect(email.subject).toMatch(/Rezervare anulată/)
  })

  it("tells the client when the performer cancels, with the reason", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const booking = await book(performer, client)
    await setStatus(performer, booking._id, "confirmed")
    await emailsSettled()
    outbox.length = 0

    expect((await cancel(performer, booking._id, { reason: "Toboșarul e bolnav" })).status).toBe(200)
    const [email] = await sent()
    expect(email.to).toBe(client.data.email)
    expect(email.html).toContain("Toboșarul e bolnav")
    expect(email.html).toContain(`/browse?data=${booking.date}`)
  })

  it("sends nothing when a request is refused", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    const res = await api()
      .post("/api/bookings")
      .set(auth(client))
      .send({ performerId: performer.user._id, date: dateFromToday(30), timeSlot: { start: "18:00", end: "20:00" } })
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(await sent()).toHaveLength(0)
  })

  it("shows what people typed as text, never as HTML", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    await book(performer, client, {
      clientName: '<img src=x onerror="alert(1)">',
      message: '<a href="https://evil.example">Click</a>',
    })
    const toPerformer = (await sent()).find((e) => e.to === performer.data.email)
    expect(toPerformer.html).not.toContain("<img src=x")
    expect(toPerformer.html).not.toContain('<a href="https://evil.example"')
    expect(toPerformer.html).toContain(escapeHtml('<a href="https://evil.example">Click</a>'))
  })
})

describe("Sending through Resend", () => {
  const originalKey = process.env.RESEND_API_KEY
  afterEach(() => {
    vi.unstubAllGlobals()
    if (originalKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = originalKey
  })

  it("posts the email to Resend's API with the key and the default sender", async () => {
    process.env.RESEND_API_KEY = "re_test_key"
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"id":"1"}', { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)

    await sendEmail({ to: "ana@example.test", subject: "Salut", html: "<p>Salut</p>", text: "Salut", replyTo: "x@example.test" })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe("https://api.resend.com/emails")
    expect(options.headers.Authorization).toBe("Bearer re_test_key")
    const body = JSON.parse(options.body)
    expect(body).toMatchObject({ from: DEFAULT_FROM, to: ["ana@example.test"], subject: "Salut", reply_to: "x@example.test" })
  })

  it("keeps the booking even when the email can't be sent", async () => {
    const performer = await createPerformer()
    const client = await createClient()
    process.env.RESEND_API_KEY = "re_test_key"
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"message":"testing emails only"}', { status: 403 })))
    const errors = vi.spyOn(console, "error").mockImplementation(() => {})

    const booking = await book(performer, client)
    await emailsSettled()

    expect(booking.status).toBe("pending")
    expect(errors).toHaveBeenCalledWith(expect.stringMatching(/not sent.*Resend answered 403/s))
    errors.mockRestore()
  })
})
