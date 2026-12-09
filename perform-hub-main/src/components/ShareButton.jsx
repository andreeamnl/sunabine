import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

// "Distribuie": opens the phone's share menu (WhatsApp, Instagram,
// Telegram…); where there's none (most computers), copies the link instead.
// The link is the profile's main address, whose preview shows the artist's
// photo and name (written at build time by scripts/seo-files.mjs).
const ShareButton = ({ title, url }) => {
  const { t } = useTranslation()
  const [state, setState] = useState("idle") // idle | copied | manual
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        if (error?.name === "AbortError") return // closed the share menu
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setState("copied")
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setState("idle"), 2500)
    } catch {
      setState("manual") // copying isn't allowed here: show the link to copy by hand
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button type="button" onClick={share} className="btn-outline h-10 gap-2 px-4 text-sm">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v13" />
        </svg>
        <span aria-live="polite">{state === "copied" ? t("Link copiat") : t("Distribuie")}</span>
      </button>
      {state === "manual" && (
        <input
          readOnly
          value={url}
          onFocus={(event) => event.target.select()}
          aria-label={t("Linkul profilului")}
          className="input h-9 w-72 max-w-full text-sm"
        />
      )}
    </div>
  )
}

export default ShareButton
