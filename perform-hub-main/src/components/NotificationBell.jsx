import { useEffect, useRef, useState } from "react"
import { Trans, useTranslation } from "react-i18next"
import { Link, useNavigate } from "react-router-dom"
import { useNotificationStore } from "../store/notificationStore"
import i18n, { locale, tKey } from "../i18n"

// "20 decembrie" / "20 декабря"
const day = (isoDate) =>
  new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  )

// "acum 5 minute", "ieri", "3 dec." (and the same in Russian)
function timeAgo(iso) {
  const relative = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" })
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000
  if (seconds < 60) return i18n.t("chiar acum")
  if (seconds < 3600) return relative.format(-Math.round(seconds / 60), "minute")
  if (seconds < 86400) return relative.format(-Math.round(seconds / 3600), "hour")
  if (seconds < 7 * 86400) return relative.format(-Math.round(seconds / 86400), "day")
  return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short" }).format(new Date(iso))
}

// One line about what happened, from the reader's side. Names are passed as
// elements (<client/>, <performer/>), never mixed into the translated text.
function describe({ type, booking }) {
  if (!booking) return i18n.t("O rezervare a fost actualizată")
  const values = { when: day(booking.date) }
  const components = {
    client: <strong>{booking.clientName}</strong>,
    performer: <strong>{booking.performerName || i18n.t("Artistul")}</strong>,
  }
  const line = (key) => <Trans i18nKey={key} values={values} components={components} />
  switch (type) {
    case "requested":
      return line(tKey("Cerere nouă de la <client/> pentru {{when}}"))
    case "canceledByClient":
      return line(tKey("<client/> a anulat rezervarea din {{when}}"))
    case "confirmed":
      return line(tKey("<performer/> a confirmat rezervarea din {{when}}"))
    case "rejected":
      return line(tKey("<performer/> nu poate accepta cererea pentru {{when}}"))
    case "canceledByPerformer":
      return line(tKey("<performer/> a anulat rezervarea din {{when}}"))
    default:
      return line(tKey("Rezervarea din {{when}} a fost actualizată"))
  }
}

// The bell in the header with the number of unread notifications. Opening it
// shows the latest ones and marks them read; each leads to the dashboard.
// On phones the list opens across the whole width under the header.
const NotificationBell = () => {
  const { t } = useTranslation()
  const { unread, items, loaded, loading, fetchList, markAllRead } = useNotificationStore()
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)
  const navigate = useNavigate()

  const toggle = async () => {
    if (open) return setOpen(false)
    setOpen(true)
    await fetchList()
    if (useNotificationStore.getState().unread > 0) markAllRead()
  }

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event) => !wrapper.current?.contains(event.target) && setOpen(false)
    const onKey = (event) => event.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onClick)
    window.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  const goToBookings = () => {
    setOpen(false)
    navigate("/dashboard")
  }

  return (
    <div ref={wrapper} className="md:relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={t("count.unreadNotifications", { count: unread })}
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.7V5a2 2 0 10-4 0v.3A6 6 0 006 11v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unread > 0 && (
          <span className="absolute right-1 top-1 h-[18px] min-w-[18px] rounded-full bg-[hsl(var(--primary))] px-1 text-center text-[11px] font-bold leading-[18px] text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t("Notificări")}
          className="absolute inset-x-4 top-full z-50 mt-2 overflow-hidden rounded-xl border bg-white shadow-xl md:inset-x-auto md:right-0 md:w-[22rem]"
        >
          <div className="border-b px-4 py-3">
            <h2 className="font-semibold">{t("Notificări")}</h2>
          </div>
          {loading && !loaded ? (
            <p className="px-4 py-8 text-center text-sm text-[hsl(var(--muted-foreground))]">{t("Se încarcă…")}</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
              {t("Nimic nou deocamdată. Aici apar cererile de rezervare și răspunsurile la ele.")}
            </p>
          ) : (
            <ul className="max-h-[60vh] divide-y overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={goToBookings}
                    className="link-plain flex w-full gap-3 px-4 py-3 text-left text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 flex-none rounded-full ${item.read ? "" : "bg-[hsl(var(--primary))]"}`}
                      aria-label={item.read ? undefined : t("nouă")}
                    />
                    <span>
                      <span className="block text-sm leading-snug">{describe(item)}</span>
                      <span className="mt-0.5 block text-xs text-[hsl(var(--muted-foreground))]">
                        {timeAgo(item.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="block border-t px-4 py-3 text-center text-sm font-medium"
          >
            {t("Vezi toate rezervările")}
          </Link>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
