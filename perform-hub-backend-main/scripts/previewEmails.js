// Writes every email as an HTML file to email-previews/, with sample data, so
// they can be opened in a browser and checked before sending anything.
// Run with: npm run emails:preview
import { mkdir, writeFile } from "node:fs/promises"
import * as bookingEmails from "../emails/bookingEmails.js"
import { passwordChangedEmail, passwordResetEmail } from "../emails/accountEmails.js"
import { escapeHtml, siteUrl } from "../emails/layout.js"

const booking = {
  date: "2026-12-19",
  timeSlot: { start: "18:00", end: "22:00" },
  eventType: "Wedding",
  eventLocation: "Restaurantul Codru, Chișinău",
  clientName: "Ana Popescu",
  clientEmail: "ana@example.test",
  message: "Bună! Căutăm o trupă pentru nunta noastră, aproximativ 120 de invitați.\nAți putea cânta și câteva piese moldovenești?",
  cancellationReason: "Din păcate, solista noastră s-a îmbolnăvit. Ne pare foarte rău!",
}
const performer = { name: "Trio Aurora", phone: "+373 69 000 000", email: "aurora@example.test" }

const templates = [
  "requestToPerformer",
  "requestReceivedToClient",
  "confirmedToClient",
  "rejectedToClient",
  "canceledByClientToPerformer",
  "canceledByPerformerToClient",
]

await mkdir("email-previews", { recursive: true })
const links = []
const emails = [
  ...templates.map((name) => [name, bookingEmails[name]({ booking, performer })]),
  [
    "passwordResetEmail",
    passwordResetEmail({ name: "Ana Popescu", url: siteUrl("/reset-password#token=example"), minutes: 60 }),
  ],
  [
    "passwordChangedEmail",
    passwordChangedEmail({ name: "Ana Popescu", loginUrl: siteUrl("/login"), resetUrl: siteUrl("/forgot-password") }),
  ],
]
for (const [name, { subject, html }] of emails) {
  await writeFile(`email-previews/${name}.html`, html)
  links.push(`<li><a href="${name}.html">${escapeHtml(subject)}</a> <small>(${name})</small></li>`)
}
await writeFile(
  "email-previews/index.html",
  `<!doctype html><meta charset="utf-8"><title>Emails</title><h1>SunăBine emails</h1><ul>${links.join("")}</ul>`,
)
console.log(`Wrote ${emails.length} emails to email-previews/ (open email-previews/index.html)`)
