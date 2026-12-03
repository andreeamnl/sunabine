// Runs after `vite build` (see "build" in package.json). Writes into dist/:
// - robots.txt: which pages may be crawled, and where the sitemap is
// - sitemap.xml: every public page, including each artist's profile
// - performer/<id>/index.html for every artist: the website's page with the
//   artist's own title, description and photo in the head. Apps that build
//   link previews without running JavaScript (WhatsApp, Facebook, Telegram)
//   read these; people get the same website as on any other address.
//
// The artists come from the API (VITE_API_URL), so the sitemap is refreshed
// on every deploy. If the API can't be reached (e.g. the GitHub checks, which
// have no API), the sitemap lists only the fixed pages; the build never fails
// because of it.
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { loadEnv } from "vite"
// The website's own wording for genres and cities ("chisinau" → "Chișinău")
import { genreLabel } from "../src/utils/labels.js"
import { formatLocation } from "../src/utils/text.js"
import { profilePath } from "../src/utils/paths.js"

const env = { ...loadEnv("production", process.cwd(), "VITE_"), ...process.env }
const SITE_URL = (env.VITE_SITE_URL || "https://sunabine.onrender.com").replace(/\/+$/, "")
const API_URL = (env.VITE_API_URL || "").replace(/\/+$/, "")
// The free backend may be asleep; waking it can take close to a minute
const TIMEOUT_MS = 90_000

const PRIVATE = ["/dashboard", "/stats", "/login", "/forgot-password", "/reset-password", "/account-deleted"]
const PAGES = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/browse", priority: "0.9", changefreq: "daily" },
  { path: "/register", priority: "0.5", changefreq: "monthly" },
  { path: "/privacy", priority: "0.2", changefreq: "yearly" },
  { path: "/terms", priority: "0.2", changefreq: "yearly" },
]

async function fetchPerformers() {
  if (!API_URL) return []
  try {
    const response = await fetch(`${API_URL}/api/performers`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) throw new Error(`API answered ${response.status}`)
    const body = await response.json()
    const performers = Array.isArray(body) ? body : body.performers || []
    return performers.filter((p) => /^[a-f\d]{24}$/i.test(String(p._id)))
  } catch (error) {
    console.warn(`sitemap: artists left out (${error.message})`)
    return []
  }
}

const escapeXml = (text) => String(text).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c])

const performers = await fetchPerformers()
const pages = [
  ...PAGES,
  ...performers.map((p) => ({
    path: profilePath(p._id),
    priority: "0.8",
    changefreq: "weekly",
    lastmod: p.updatedAt ? String(p.updatedAt).slice(0, 10) : undefined,
  })),
]
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (page) => `  <url>
    <loc>${escapeXml(SITE_URL + page.path)}</loc>${page.lastmod ? `\n    <lastmod>${page.lastmod}</lastmod>` : ""}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`
const robots = `User-agent: *
Allow: /
${PRIVATE.map((path) => `Disallow: ${path}`).join("\n")}

Sitemap: ${SITE_URL}/sitemap.xml
`

await writeFile("dist/sitemap.xml", sitemap)
await writeFile("dist/robots.txt", robots)
console.log(`sitemap: ${pages.length} pages (${pages.length - PAGES.length} artists) for ${SITE_URL}`)

// ---------- Link previews for each artist ----------

const escapeHtml = (text) =>
  String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
const clip = (text, max = 160) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim()
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`
}

// A 1200×630 crop (the shape previews use) of the artist's best landscape
// picture: the banner, else their first photo or video frame, else the
// profile picture. Cloudinary crops it around what matters (g_auto).
const PREVIEW = "c_fill,g_auto,w_1200,h_630,q_auto,f_jpg"
function previewImage(p) {
  const firstMedia = (p.media || []).find((m) => m?.url)
  const url = p.bannerImage || firstMedia?.url || p.profileImage
  if (!url) return `${SITE_URL}/hero-1280.jpg`
  const image = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/)
  if (image) return `${image[1]}${PREVIEW}/${image[2]}`
  const video = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)\.[a-z0-9]+$/i)
  if (video) return `${video[1]}so_0,${PREVIEW}/${video[2]}.jpg`
  return url
}

function previewHead(p) {
  const url = `${SITE_URL}${profilePath(p._id)}`
  const title = [p.name, [genreLabel(p.genre), formatLocation(p.location)].filter(Boolean).join(", ")]
    .filter(Boolean)
    .join(" – ")
  const description = clip(p.bio) || `Rezervă ${p.name} pentru evenimentul tău: vezi zilele libere și trimite o cerere pe SunăBine.`
  const t = escapeHtml(`${title} | SunăBine`)
  const d = escapeHtml(description)
  return `<!-- page-meta -->
    <title>${t}</title>
    <meta name="description" content="${d}" />
    <link rel="canonical" href="${escapeHtml(url)}" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="SunăBine" />
    <meta property="og:locale" content="ro_RO" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${d}" />
    <meta property="og:url" content="${escapeHtml(url)}" />
    <meta property="og:image" content="${escapeHtml(previewImage(p))}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <!-- /page-meta -->`
}

const shell = await readFile("dist/index.html", "utf8")
const META = /<!-- page-meta -->[\s\S]*?<!-- \/page-meta -->/
if (!META.test(shell)) throw new Error("dist/index.html has no page-meta markers")
for (const p of performers) {
  const html = shell.replace(META, () => previewHead(p))
  await mkdir(`dist/performer/${p._id}`, { recursive: true })
  await writeFile(`dist/performer/${p._id}/index.html`, html)
}
console.log(`previews: ${performers.length} artist pages`)
