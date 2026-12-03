// Runs after `vite build` (see "build" in package.json). Writes two files that
// search engines read, into dist/:
// - robots.txt: which pages may be crawled, and where the sitemap is
// - sitemap.xml: every public page, including each artist's profile
//
// The artists come from the API (VITE_API_URL), so the sitemap is refreshed
// on every deploy. If the API can't be reached (e.g. the GitHub checks, which
// have no API), the sitemap lists only the fixed pages; the build never fails
// because of it.
import { writeFile } from "node:fs/promises"
import { loadEnv } from "vite"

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

async function performerPages() {
  if (!API_URL) return []
  try {
    const response = await fetch(`${API_URL}/api/performers`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) throw new Error(`API answered ${response.status}`)
    const body = await response.json()
    const performers = Array.isArray(body) ? body : body.performers || []
    return performers
      .filter((p) => /^[a-f\d]{24}$/i.test(String(p._id)))
      .map((p) => ({
        path: `/performer/${p._id}`,
        priority: "0.8",
        changefreq: "weekly",
        lastmod: p.updatedAt ? String(p.updatedAt).slice(0, 10) : undefined,
      }))
  } catch (error) {
    console.warn(`sitemap: artists left out (${error.message})`)
    return []
  }
}

const escapeXml = (text) => String(text).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c])

const pages = [...PAGES, ...(await performerPages())]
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
