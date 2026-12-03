// The website's public address and default texts for search engines and link
// previews. When SunăBine moves to its own domain, set VITE_SITE_URL (on
// Render, for the static site) to the new address.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://sunabine.onrender.com").replace(/\/+$/, "")
export const SITE_NAME = "SunăBine"
export const DEFAULT_TITLE = "SunăBine – rezervă artiști pentru evenimente în Moldova"
export const DEFAULT_DESCRIPTION =
  "Găsește muzicieni, trupe și DJ din Moldova pentru nunți, petreceri și evenimente de firmă. Vezi când sunt liberi și trimite o cerere de rezervare în câteva minute."
