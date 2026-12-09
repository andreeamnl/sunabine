import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Overlay from "./Overlay"
import PerformerImage from "./PerformerImage"
import { IMAGE_WIDTHS, optimizedImage, playableVideo } from "../utils/images"

// Full-screen photos and videos, the way Instagram shows stories:
// - progress bars at the top, one per item; photos stay 5 seconds, videos
//   play to the end, then the next item starts
// - tap the right side for the next item, the left side to go back
// - press and hold to pause; swipe down (or Escape) to close
// - swipe left/right, or the arrow keys, also move between items
const PHOTO_MS = 5000
const HOLD_MS = 200
const LEFT_ZONE = 0.3 // share of the width that goes back when tapped

const StoryViewer = ({ media, startIndex = 0, name, avatar, onClose }) => {
  const { t } = useTranslation()
  const [index, setIndex] = useState(startIndex)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [held, setHeld] = useState(false)
  const [muted, setMuted] = useState(false)
  const [needsTap, setNeedsTap] = useState(false)
  const [dragY, setDragY] = useState(0)
  const videoRef = useRef(null)
  const elapsed = useRef(0)
  const pointer = useRef(null)
  const holdTimer = useRef(null)
  const closeButton = useRef(null)

  const count = media.length
  const item = media[index]
  const isVideo = item?.type === "video"
  const photoUrl = isVideo ? null : optimizedImage(item?.url, IMAGE_WIDTHS.full)

  const goTo = useCallback((nextIndex) => {
    elapsed.current = 0
    setProgress(0)
    setReady(false)
    setNeedsTap(false)
    setIndex(nextIndex)
  }, [])

  const next = useCallback(() => {
    if (index < count - 1) goTo(index + 1)
    else onClose()
  }, [index, count, goTo, onClose])

  const prev = useCallback(() => {
    if (index > 0) {
      goTo(index - 1)
    } else {
      // First item: start it again
      elapsed.current = 0
      setProgress(0)
      if (videoRef.current) videoRef.current.currentTime = 0
    }
  }, [index, goTo])

  const paused = held || !ready || needsTap

  // Moves the progress bar; a photo moves on after 5 seconds, a video when it ends
  useEffect(() => {
    if (paused) return undefined
    let frame
    let last = performance.now()
    const tick = (now) => {
      if (isVideo) {
        const video = videoRef.current
        if (video?.duration) setProgress(video.currentTime / video.duration)
      } else {
        elapsed.current += now - last
        last = now
        if (elapsed.current >= PHOTO_MS) {
          next()
          return
        }
        setProgress(elapsed.current / PHOTO_MS)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused, isVideo, next])

  // Videos start as soon as they're shown, with sound where the browser
  // allows it (otherwise muted, with a button to turn sound on)
  useEffect(() => {
    const video = videoRef.current
    if (!isVideo || !video) return
    if (held) {
      video.pause()
      return
    }
    video.play()?.catch(() => {
      video.muted = true
      setMuted(true)
      // Still refused (e.g. iPhone in Low Power Mode): wait for a tap
      video.play()?.catch(() => setNeedsTap(true))
    })
  }, [isVideo, held, index])

  // Loads the next photo in the background so it appears without a wait
  useEffect(() => {
    const upcoming = media[index + 1]
    if (upcoming?.type === "image") new Image().src = optimizedImage(upcoming.url, IMAGE_WIDTHS.full)
  }, [index, media])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose()
      else if (event.key === "ArrowRight") next()
      else if (event.key === "ArrowLeft") prev()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [next, prev, onClose])

  // Focus returns to whatever opened the viewer when it closes. It's noted
  // while rendering, before Overlay hides the page (which drops focus), and
  // restored a moment after closing, once the page is visible again.
  const openedFrom = useRef(document.activeElement)
  useEffect(() => {
    const previousFocus = openedFrom.current
    closeButton.current?.focus()
    return () => {
      setTimeout(() => previousFocus?.focus?.(), 0)
    }
  }, [])

  const onPointerDown = (event) => {
    if (event.button > 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    pointer.current = { x: event.clientX, y: event.clientY, time: performance.now() }
    holdTimer.current = setTimeout(() => setHeld(true), HOLD_MS)
  }

  const onPointerMove = (event) => {
    if (!pointer.current) return
    const dy = event.clientY - pointer.current.y
    if (dy > 10) {
      setHeld(true)
      setDragY(dy)
    }
  }

  const endPointer = (event, cancelled = false) => {
    clearTimeout(holdTimer.current)
    const start = pointer.current
    pointer.current = null
    setHeld(false)
    setDragY(0)
    if (!start || cancelled) return

    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (dy > 100 && dy > Math.abs(dx)) return onClose()
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? next() : prev()

    const wasHold = performance.now() - start.time >= HOLD_MS
    if (wasHold || Math.abs(dx) > 10 || Math.abs(dy) > 10) return
    const box = event.currentTarget.getBoundingClientRect()
    if (event.clientX - box.left < box.width * LEFT_ZONE) prev()
    else next()
  }

  const toggleSound = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !muted
    setMuted(!muted)
  }

  const startVideo = () => {
    setNeedsTap(false)
    videoRef.current?.play()?.catch(() => setNeedsTap(true))
  }

  if (!item) return null

  return (
    <Overlay cover="#000">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("Fotografii și videoclipuri: {{name}}", { name })}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black sm:bg-neutral-950/95"
      >
        <button
          type="button"
          onClick={prev}
          disabled={index === 0}
          aria-label={t("Înapoi")}
          className="absolute left-6 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow transition hover:bg-white disabled:opacity-0 sm:flex"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div
          className="relative h-[100dvh] w-full overflow-hidden bg-neutral-900 sm:aspect-[9/16] sm:h-[92vh] sm:w-auto sm:rounded-2xl"
          style={{
            transform: dragY ? `translateY(${dragY}px) scale(${Math.max(0.85, 1 - dragY / 1500)})` : undefined,
            transition: dragY ? "none" : "transform 200ms ease-out",
          }}
        >
          {/* Tap / hold / swipe area */}
          <div
            className="absolute inset-0 touch-none select-none [-webkit-touch-callout:none]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => endPointer(event)}
            onPointerCancel={(event) => endPointer(event, true)}
            onContextMenu={(event) => event.preventDefault()}
          >
            {isVideo ? (
              <video
                key={index}
                ref={videoRef}
                src={playableVideo(item.url)}
                playsInline
                preload="auto"
                muted={muted}
                onLoadedData={() => setReady(true)}
                onPlaying={() => setReady(true)}
                onEnded={next}
                className="h-full w-full object-contain"
              />
            ) : (
              <>
                {/* The same photo, blurred, fills the space around it */}
                <img
                  src={photoUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl"
                />
                <img
                  key={index}
                  src={photoUrl}
                  alt={t("Fotografia {{number}} din {{total}}", { number: index + 1, total: count })}
                  draggable={false}
                  onLoad={() => setReady(true)}
                  onError={() => setReady(true)}
                  className="relative h-full w-full object-contain"
                />
              </>
            )}
          </div>

          {!ready && !needsTap && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            </div>
          )}

          {needsTap && (
            <button
              type="button"
              onClick={startVideo}
              aria-label={t("Pornește videoclipul")}
              className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white"
            >
              <svg className="ml-1 h-8 w-8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
          )}

          {/* Progress bars, name and buttons; hidden while holding, like Instagram */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 via-black/25 to-transparent px-3 pb-10 pt-3 transition-opacity duration-200 ${
              held ? "opacity-0" : "opacity-100"
            }`}
          >
            <div className="flex gap-1" aria-hidden="true">
              {media.map((_, i) => (
                <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{ width: `${i < index ? 100 : i === index ? progress * 100 : 0}%` }}
                  />
                </div>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-2">
              <div className="h-8 w-8 flex-none overflow-hidden rounded-full bg-white/20 ring-1 ring-white/40">
                <PerformerImage src={avatar} name={name} alt="" variant="avatar" />
              </div>
              <span className="truncate text-sm font-semibold text-white">{name}</span>
              <span className="flex-none text-xs text-white/70">
                {index + 1}/{count}
              </span>

              <div className="pointer-events-auto ml-auto flex flex-none items-center">
                {isVideo && (
                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-label={muted ? t("Pornește sunetul") : t("Oprește sunetul")}
                    className="flex h-11 w-11 items-center justify-center text-white"
                  >
                    {muted ? (
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"
                        />
                      </svg>
                    ) : (
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14"
                        />
                      </svg>
                    )}
                  </button>
                )}
                <button
                  ref={closeButton}
                  type="button"
                  onClick={onClose}
                  aria-label={t("Închide")}
                  className="flex h-11 w-11 items-center justify-center text-white"
                >
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={next}
          aria-label={index < count - 1 ? t("Înainte") : t("Închide")}
          className="absolute right-6 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow transition hover:bg-white sm:flex"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </Overlay>
  )
}

export default StoryViewer
