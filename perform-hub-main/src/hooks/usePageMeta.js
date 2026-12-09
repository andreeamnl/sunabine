import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME, SITE_URL } from "../config/site"

// Sets what search engines and browser tabs show for the current page:
// - title: "Trio Aurora – Jazz, Chișinău" becomes "Trio Aurora – Jazz, Chișinău | SunăBine"
//   (pages pass it already translated; the defaults are translated here)
// - description: one or two sentences for the search result (cut to ~160 characters)
// - path: the page's main address, e.g. "/browse" even when filters are added
// - noindex: keeps private pages (dashboard, password pages) out of search results
// - structuredData: a schema.org object describing the page (e.g. an artist)
const MAX_DESCRIPTION = 160

const clip = (text) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim()
  if (clean.length <= MAX_DESCRIPTION) return clean
  return `${clean.slice(0, MAX_DESCRIPTION - 1).replace(/\s+\S*$/, "")}…`
}

function setTag(selector, create, attribute, value) {
  let tag = document.head.querySelector(selector)
  if (value === null) {
    tag?.remove()
    return
  }
  if (!tag) {
    tag = create()
    document.head.appendChild(tag)
  }
  tag.setAttribute(attribute, value)
}

const meta = (name) => () => Object.assign(document.createElement("meta"), { name })
const property = (name) => () => {
  const tag = document.createElement("meta")
  tag.setAttribute("property", name)
  return tag
}

export function usePageMeta({ title, description, path, noindex = false, structuredData = null }) {
  const { t, i18n } = useTranslation()
  const structuredJson = structuredData ? JSON.stringify(structuredData) : null
  // The defaults from config/site.js, in the current language (entries in i18n/ru.js)
  const defaultTitle = t(DEFAULT_TITLE)
  const defaultDescription = t(DEFAULT_DESCRIPTION)

  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : defaultTitle
    const text = clip(description) || defaultDescription
    const url = path ? `${SITE_URL}${path}` : null

    document.title = fullTitle
    setTag('meta[name="description"]', meta("description"), "content", text)
    setTag('meta[name="robots"]', meta("robots"), "content", noindex ? "noindex, nofollow" : "index, follow")
    setTag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", noindex ? null : url)
    setTag('meta[property="og:title"]', property("og:title"), "content", fullTitle)
    setTag('meta[property="og:description"]', property("og:description"), "content", text)
    setTag('meta[property="og:url"]', property("og:url"), "content", url)

    let script = null
    if (structuredJson) {
      script = Object.assign(document.createElement("script"), { type: "application/ld+json", text: structuredJson })
      document.head.appendChild(script)
    }
    return () => script?.remove()
  }, [title, description, path, noindex, structuredJson, defaultTitle, defaultDescription, i18n.language])
}
