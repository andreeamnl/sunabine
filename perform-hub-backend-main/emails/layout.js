// The shared look of every email SunăBine sends, plus helpers. Each email is
// { subject, html, text }: an HTML version and a plain-text one for email
// apps that don't show HTML. Everything a person typed goes through
// escapeHtml (or b), so it can't add links or markup to an email.

const BRAND = "#ec1329"
const TEXT = "#151b28"
const MUTED = "#5b6475"

export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  )

// Address of a page on the website (CLIENT_URL is the website's address)
export const siteUrl = (path = "") =>
  `${(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "")}${path}`

// The shared look of every email: white card, short text, one red button.
// Plain tables and inline styles, which every email app understands.
const WHY_RECEIVED = "Primești acest email pentru că ai un cont pe SunăBine."

export function layout({
  heading,
  paragraphs = [],
  details = [],
  quote = null,
  button = null,
  footnote = null,
  whyReceived = WHY_RECEIVED,
}) {
  const p = (html) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:${TEXT}">${html}</p>`
  const rows = details
    .filter(([, value]) => value)
    .map(
      ([label, value]) => `<tr>
          <td style="padding:6px 16px 6px 0;font-size:14px;color:${MUTED};white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td>
          <td style="padding:6px 0;font-size:14px;color:${TEXT};font-weight:600">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("")

  return `<!doctype html>
<html lang="ro">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
        <tr><td style="padding:24px 28px 0;font-size:22px;font-weight:800;color:${BRAND}">SunăBine</td></tr>
        <tr><td style="padding:16px 28px 8px">
          <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:${TEXT}">${escapeHtml(heading)}</h1>
          ${paragraphs.map(p).join("\n          ")}
          ${rows ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${rows}</table>` : ""}
          ${
            quote
              ? `<div style="margin:0 0 16px;padding:12px 16px;border-left:3px solid ${BRAND};background:#f9fafb;font-size:15px;line-height:1.5;color:${TEXT};white-space:pre-line">${escapeHtml(quote)}</div>`
              : ""
          }
          ${
            button
              ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="border-radius:8px;background:${BRAND}">
            <a href="${escapeHtml(button.url)}" style="display:inline-block;padding:12px 22px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${escapeHtml(button.label)}</a>
          </td></tr></table>`
              : ""
          }
        </td></tr>
        <tr><td style="padding:16px 28px 24px;border-top:1px solid #e5e7eb;font-size:13px;line-height:1.5;color:${MUTED}">
          ${footnote ? `${footnote}<br>` : ""}${whyReceived}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// The same email as plain text, for email apps that don't show HTML
export function plainText({ heading, paragraphs = [], details = [], quote = null, button = null, footnote = null }) {
  const strip = (html) =>
    html
      .replace(/<[^>]+>/g, "")
      .replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[name])
  return [
    heading,
    "",
    ...paragraphs.map(strip),
    ...details.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
    ...(quote ? ["", `„${quote}”`] : []),
    ...(button ? ["", `${button.label}: ${button.url}`] : []),
    "",
    "—",
    ...(footnote ? [strip(footnote)] : []),
    "SunăBine",
  ].join("\n")
}

export const email = (subject, content) => ({ subject, html: layout(content), text: plainText(content) })
export const b = (value) => `<strong>${escapeHtml(value)}</strong>`
