// Sends emails through Resend (https://resend.com) over its HTTP API.
//
// - RESEND_API_KEY set: emails are sent.
// - Not set: on a developer's computer the whole email is printed to the
//   console (so links can be followed); anywhere else it's only noted.
// - Tests: emails are collected in `outbox` instead of being sent.
//
// EMAIL_FROM is the sender. Until SunăBine has its own domain it defaults to
// Resend's test sender, which only delivers to the address of the Resend
// account itself; adding a domain in Resend and setting EMAIL_FROM to an
// address on it makes emails reach everyone.
//
// Sending never fails the request that triggered it: the booking is saved
// either way, and a failed email is logged.
import { logError, redact } from "./log.js"

export const DEFAULT_FROM = "SunăBine <onboarding@resend.dev>"
const RESEND_URL = "https://api.resend.com/emails"
const TIMEOUT_MS = 10_000

// Running on a developer's computer (the website is on localhost). Only
// then are whole emails printed: they contain personal data and links.
const isLocalSite = () =>
  process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(process.env.CLIENT_URL || "")

// Emails "sent" while testing (NODE_ENV=test and no RESEND_API_KEY)
export const outbox = []
const inFlight = new Set()

// message: { to, subject, html, text, replyTo? }. Returns a promise that
// settles once the email was handled; callers don't need to wait for it.
export function sendEmail(message) {
  const task = deliver(message).catch((error) => logError(`Email "${message.subject}" not sent`, error))
  inFlight.add(task)
  task.finally(() => inFlight.delete(task))
  return task
}

// Runs work (looking people up, then sending) after the response has gone
// out, logging instead of throwing if it fails
export function runInBackground(label, work) {
  const task = Promise.resolve()
    .then(work)
    .catch((error) => logError(label, error))
  inFlight.add(task)
  task.finally(() => inFlight.delete(task))
  return task
}

// Waits for every email still being prepared or sent (used by tests)
export const emailsSettled = () => Promise.all([...inFlight])

async function deliver({ to, subject, html, text, replyTo }) {
  // ".invalid" addresses are placeholders that can never receive email
  if (!to || /\.invalid$/i.test(to)) return
  const key = process.env.RESEND_API_KEY

  if (!key) {
    if (process.env.NODE_ENV === "test") outbox.push({ to, subject, html, text, replyTo })
    // Local development: show the whole email, so links (e.g. password reset) can be followed
    else if (isLocalSite()) console.log(`\n--- Email (not sent, no RESEND_API_KEY) to ${to}: ${subject}\n${text}\n---\n`)
    else console.log(`Email not sent (no RESEND_API_KEY): "${subject}" to ${redact(to)}`)
    return
  }

  const response = await fetch(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
      to: [to],
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => "")
    throw new Error(`Resend answered ${response.status}: ${detail.slice(0, 300)}`)
  }
}
