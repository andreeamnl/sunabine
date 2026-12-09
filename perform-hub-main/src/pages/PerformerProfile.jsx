import { lazy, Suspense, useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { usePerformerStore } from "../store/performerStore"
import { useAuthStore } from "../store/authStore"
import MediaGrid from "../components/MediaGrid"
import ShareButton from "../components/ShareButton"
import PerformerImage from "../components/PerformerImage"
import { formatFreeDates, todayString } from "../utils/availability"
import { formatLocation } from "../utils/text"
import { genreLabel } from "../utils/labels"
import { useStoryViewer } from "../hooks/useStoryViewer"
import { usePageMeta } from "../hooks/usePageMeta"
import { SITE_URL } from "../config/site"
import { profilePath } from "../utils/paths"
import { locale } from "../i18n"

// Opened only when someone taps a photo or asks to book: downloaded then,
// not with the profile
const StoryViewer = lazy(() => import("../components/StoryViewer"))
const BookingForm = lazy(() => import("../components/BookingForm"))

// "18:00" → "18:00"; times are shown in 24-hour format, as usual in Moldova
const formatSlot = (slot) => `${slot.start}–${slot.end}`

// "2026-12-06" → "Duminică, 6 decembrie" / "Воскресенье, 6 декабря" (only the
// first letter capitalized: month names are lowercase in both languages)
const formatDay = (isoDate) => {
  const text = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long" }).format(
    new Date(`${isoDate}T12:00:00`),
  )
  return text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1)
}

// Upcoming availability as [{ date, timeSlots }], oldest first. Older data
// stored plain date strings, which mean "available all day".
const upcomingAvailability = (availability = []) =>
  (Array.isArray(availability) ? availability : [])
    .map((item) => (typeof item === "string" ? { date: item, timeSlots: [] } : item))
    .filter((item) => item?.date && item.date >= todayString())
    .sort((a, b) => a.date.localeCompare(b.date))

const PerformerProfile = () => {
  const { t } = useTranslation()
  const { id } = useParams()
  const { currentPerformer, fetchPerformerById, isLoading, error } = usePerformerStore()
  const { isAuthenticated } = useAuthStore()

  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null)
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const story = useStoryViewer()

  const shown = currentPerformer?._id === id ? currentPerformer : null
  usePageMeta(
    shown
      ? {
          title: [shown.name, [genreLabel(shown.genre), formatLocation(shown.location)].filter(Boolean).join(", ")]
            .filter(Boolean)
            .join(" – "),
          description:
            shown.bio ||
            t("Rezervă {{name}} pentru evenimentul tău: vezi zilele libere și trimite o cerere pe SunăBine.", { name: shown.name }),
          path: profilePath(id),
          structuredData: {
            "@context": "https://schema.org",
            "@type": "MusicGroup",
            name: shown.name,
            url: `${SITE_URL}${profilePath(id)}`,
            ...(shown.genre ? { genre: genreLabel(shown.genre) } : {}),
            ...(shown.bio ? { description: shown.bio } : {}),
            ...(shown.profileImage ? { image: shown.profileImage } : {}),
            ...(shown.location
              ? { location: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: formatLocation(shown.location), addressCountry: "MD" } } }
              : {}),
          },
        }
      : error
        ? { title: t("Artistul nu a fost găsit"), noindex: true }
        : { title: t("Artist"), path: profilePath(id) },
  )

  useEffect(() => {
    if (id) fetchPerformerById(id)
  }, [id, fetchPerformerById])

  // Close the booking dialog with Escape
  useEffect(() => {
    if (!showBookingForm) return
    const onKey = (e) => e.key === "Escape" && setShowBookingForm(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [showBookingForm])

  const selectDate = (date) => {
    setSelectedDate(date)
    setSelectedTimeSlot(null)
    setShowLoginPrompt(false)
  }

  const selectSlot = (slot) => {
    setSelectedTimeSlot(slot)
    setShowLoginPrompt(false)
  }

  // Booking requires an account; contact details are only shared after a
  // booking is confirmed
  const handleBookClick = () => (isAuthenticated ? setShowBookingForm(true) : setShowLoginPrompt(true))

  // Placeholder while loading (also on the very first render, before loading
  // starts). At least a screen tall, so the footer isn't in view and then
  // pushed down when the profile appears. Its own key makes React build the
  // profile fresh instead of stretching the placeholder's grey bars into it,
  // which browsers count as the page jumping.
  if (isLoading || (!currentPerformer && !error)) {
    return (
      <div key="loading" className="page-container min-h-screen py-6 sm:py-10" aria-busy="true">
        <div className="h-40 animate-pulse rounded-[var(--radius)] bg-[hsl(var(--muted))] sm:h-56" />
        <div className="mt-6 h-8 w-1/3 animate-pulse rounded bg-[hsl(var(--muted))]" />
        <div className="mt-3 h-4 w-1/4 animate-pulse rounded bg-[hsl(var(--muted))]" />
      </div>
    )
  }

  if (!currentPerformer) {
    return (
      <div className="page-container py-20 text-center">
        <h1 className="text-2xl font-bold">{t("Artistul nu a fost găsit")}</h1>
        <p className="mt-2 text-[hsl(var(--muted-foreground))]">
          {t("Profilul pe care îl cauți nu există sau a fost șters.")}
        </p>
        <Link to="/browse" className="btn-primary btn-lg mt-6">
          {t("Vezi toți artiștii")}
        </Link>
      </div>
    )
  }

  const performer = currentPerformer
  const dates = upcomingAvailability(performer.availability)
  const selectedDay = dates.find((d) => d.date === selectedDate)
  // A day without time slots means "available all day"
  const needsSlot = selectedDay?.timeSlots?.length > 0
  const canRequest = selectedDay && (!needsSlot || selectedTimeSlot)
  const sectionTitle = "text-xl font-semibold tracking-tight"
  const hasMedia = performer.media?.length > 0

  return (
    <div key="profile" className="page-container py-6 sm:py-10">
      {/* Header: banner, then avatar, name, genre and city on white for easy reading */}
      <div className="relative h-40 overflow-hidden rounded-[var(--radius)] bg-[hsl(var(--muted))] sm:h-56">
        <PerformerImage src={performer.bannerImage} name={performer.name} alt="" variant="banner" />
      </div>
      <div className="flex flex-col gap-4 px-1 sm:flex-row sm:items-end sm:px-6">
        {/* relative + z-10 so the avatar overlaps the banner instead of hiding behind it.
            With photos or videos it gets an Instagram-style story ring and opens them. */}
        {hasMedia ? (
          <button
            type="button"
            onClick={() => story.open(0)}
            aria-label={t("Vezi fotografiile și videoclipurile lui {{name}}", { name: performer.name })}
            className="relative z-10 -mt-12 h-24 w-24 flex-none rounded-full bg-gradient-to-tr from-amber-400 via-[hsl(var(--primary))] to-fuchsia-600 p-[3px] shadow-md transition-transform hover:scale-[1.03] active:scale-95 sm:-mt-14 sm:h-28 sm:w-28"
          >
            <span className="block h-full w-full overflow-hidden rounded-full border-[3px] border-white bg-white">
              <PerformerImage src={performer.profileImage} name={performer.name} variant="avatar" priority />
            </span>
          </button>
        ) : (
          <div className="relative z-10 -mt-12 h-24 w-24 flex-none overflow-hidden rounded-full border-4 border-white bg-white shadow-md sm:-mt-14 sm:h-28 sm:w-28">
            <PerformerImage src={performer.profileImage} name={performer.name} variant="avatar" priority />
          </div>
        )}
        <div className="pb-1">
          <h1 className="text-3xl font-bold tracking-tight">{performer.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
            {performer.genre && (
              <span className="rounded-full bg-[hsl(var(--muted))] px-2.5 py-1 font-medium text-[hsl(var(--foreground))]">
                {genreLabel(performer.genre)}
              </span>
            )}
            {performer.location && <span>{formatLocation(performer.location)}</span>}
          </div>
        </div>
        <div className="sm:ml-auto sm:pb-1">
          <ShareButton title={t("{{name}} pe SunăBine", { name: performer.name })} url={`${SITE_URL}${profilePath(id)}`} />
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        {/* Main column: who they are, what they look and sound like */}
        <div className="space-y-10 lg:col-span-2">
          {performer.bio && (
            <section>
              <h2 className={sectionTitle}>{t("Despre")}</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed">{performer.bio}</p>
            </section>
          )}

          {hasMedia && (
            <section>
              <h2 className={sectionTitle}>{t("Foto și video")}</h2>
              <div className="mt-4">
                <MediaGrid media={performer.media} onOpen={story.open} eager={3} />
              </div>
            </section>
          )}

          <section>
            <h2 className={sectionTitle}>{t("Detalii")}</h2>
            {/* Label column as wide as the longest label, so labels and values never touch */}
            <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-3">
              {performer.genre && (
                <>
                  <dt className="text-[hsl(var(--muted-foreground))]">{t("Gen")}</dt>
                  <dd className="font-medium">{genreLabel(performer.genre)}</dd>
                </>
              )}
              {performer.location && (
                <>
                  <dt className="text-[hsl(var(--muted-foreground))]">{t("Locație")}</dt>
                  <dd className="font-medium">{formatLocation(performer.location)}</dd>
                </>
              )}
              <dt className="text-[hsl(var(--muted-foreground))]">{t("Tip spectacol")}</dt>
              <dd className="font-medium">
                {!performer.performanceType || performer.performanceType === "Live Music"
                  ? t("Muzică live")
                  : performer.performanceType}
              </dd>
              {/* Shown only when set above the default of 1, which nobody can edit yet */}
              {performer.groupSize > 1 && (
                <>
                  <dt className="text-[hsl(var(--muted-foreground))]">{t("Membri")}</dt>
                  <dd className="font-medium">{t("count.members", { count: performer.groupSize })}</dd>
                </>
              )}
            </dl>
          </section>
        </div>

        {/* Booking box: stays in view while scrolling on large screens */}
        <aside className="lg:col-span-1">
          <div className="rounded-[var(--radius)] border bg-[hsl(var(--card))] p-5 shadow-sm lg:sticky lg:top-24">
            <h2 className={sectionTitle}>{t("Rezervă")}</h2>

            {dates.length === 0 ? (
              <div className="mt-3">
                <p className="font-medium">{t("Nicio dată liberă momentan")}</p>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                  {t("{{name}} nu are încă date publicate. Revino în curând sau descoperă alți artiști.", { name: performer.name })}
                </p>
                <Link to="/browse" className="btn-outline mt-4 h-11 w-full">
                  {t("Vezi alți artiști")}
                </Link>
              </div>
            ) : (
              <>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{formatFreeDates(dates.length)}</p>

                <h3 className="mt-5 text-sm font-semibold">{t("1. Alege data")}</h3>
                <div className="mt-2 flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
                  {dates.map((day) => (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => selectDate(day.date)}
                      aria-pressed={selectedDate === day.date}
                      className={`min-h-[44px] rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                        selectedDate === day.date
                          ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/5 font-semibold text-[hsl(var(--primary))]"
                          : "hover:border-[hsl(var(--primary))]"
                      }`}
                    >
                      {formatDay(day.date)}
                    </button>
                  ))}
                </div>

                {selectedDay && (
                  <>
                    <h3 className="mt-5 text-sm font-semibold">{t("2. Alege ora")}</h3>
                    {needsSlot ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedDay.timeSlots.map((slot) => (
                          <button
                            key={`${slot.start}-${slot.end}`}
                            type="button"
                            onClick={() => selectSlot(slot)}
                            aria-pressed={selectedTimeSlot === slot}
                            className={`min-h-[44px] rounded-md border px-3 text-sm tabular-nums transition-colors ${
                              selectedTimeSlot === slot
                                ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-white"
                                : "hover:border-[hsl(var(--primary))]"
                            }`}
                          >
                            {formatSlot(slot)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">{t("Disponibil toată ziua")}</p>
                    )}
                  </>
                )}

                {showLoginPrompt ? (
                  <div className="mt-5 rounded-md bg-[hsl(var(--muted))] p-4">
                    <p className="font-medium">{t("Autentifică-te pentru a rezerva")}</p>
                    <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                      {t("Ai nevoie de un cont pentru a trimite o cerere. Datele de contact ale artistului apar după ce rezervarea este confirmată.")}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Link to="/login" className="btn-primary h-11">
                        {t("Autentificare")}
                      </Link>
                      <Link to="/register" className="text-sm font-medium">
                        {t("Creează un cont")}
                      </Link>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleBookClick}
                    disabled={!canRequest}
                    className="btn-primary btn-lg mt-5 w-full"
                  >
                    {canRequest ? t("Trimite o cerere") : selectedDay ? t("Alege o oră") : t("Alege o dată")}
                  </button>
                )}
                <p className="mt-3 text-center text-xs text-[hsl(var(--muted-foreground))]">
                  {t("Nu plătești nimic acum. Artistul confirmă sau refuză cererea.")}
                </p>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Booking form in a dialog, so it has room */}
      {showBookingForm && selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center"
          onClick={(e) => e.target === e.currentTarget && setShowBookingForm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("Cerere de rezervare pentru {{name}}", { name: performer.name })}
            className="w-full max-w-2xl rounded-[var(--radius)] bg-white p-5 shadow-xl sm:p-6"
          >
            <Suspense fallback={<p className="py-10 text-center text-[hsl(var(--muted-foreground))]">{t("Se încarcă…")}</p>}>
              <BookingForm
                performer={performer}
                selectedDate={selectedDate}
                selectedTimeSlot={selectedTimeSlot || { start: "00:00", end: "23:59" }}
                onClose={() => setShowBookingForm(false)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {story.index !== null && hasMedia && (
        <Suspense fallback={null}>
          <StoryViewer
            media={performer.media}
            startIndex={story.index}
            name={performer.name}
            avatar={performer.profileImage}
            onClose={story.close}
          />
        </Suspense>
      )}
    </div>
  )
}

export default PerformerProfile
