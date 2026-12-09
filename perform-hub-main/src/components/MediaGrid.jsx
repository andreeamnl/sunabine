import i18n from "../i18n"
import { IMAGE_WIDTHS, optimizedImage, videoPoster } from "../utils/images"

// An artist's photos and videos as an Instagram-style profile grid: three
// columns of portrait tiles; videos carry a play mark. Tapping a tile calls
// onOpen with its position. `leading` is an optional extra first tile (the
// "add" button in the dashboard). The first `eager` tiles load right away
// (on a profile, the first row is often among the first things on screen).
const MediaGrid = ({ media, onOpen, leading = null, labelFor = defaultLabel, eager = 0 }) => (
  <ul className="grid grid-cols-3 gap-0.5 overflow-hidden rounded-[var(--radius)]">
    {leading && <li>{leading}</li>}
    {media.map((item, i) => (
      <li key={`${i}-${item.url}`}>
        <button
          type="button"
          onClick={() => onOpen(i)}
          aria-label={labelFor(item, i, media.length)}
          className="group relative block aspect-[3/4] w-full overflow-hidden bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--ring))]"
        >
          <MediaThumbnail
            item={item}
            eager={i < eager}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          {item.type === "video" && (
            <span className="absolute right-1.5 top-1.5 text-white drop-shadow" aria-hidden="true">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          )}
        </button>
      </li>
    ))}
  </ul>
)

function defaultLabel(item, i, total) {
  const values = { number: i + 1, total }
  return item.type === "video"
    ? i18n.t("Deschide videoclipul {{number}} din {{total}}", values)
    : i18n.t("Deschide fotografia {{number}} din {{total}}", values)
}

// The picture shown for a photo or video in grids and lists
export function MediaThumbnail({ item, className, eager = false }) {
  const src =
    item.type === "video"
      ? videoPoster(item.url, IMAGE_WIDTHS.thumbnail)
      : optimizedImage(item.url, IMAGE_WIDTHS.thumbnail)
  if (src) return <img src={src} alt="" loading={eager ? "eager" : "lazy"} draggable={false} className={className} />
  // A video stored elsewhere: its first frame
  return <video src={`${item.url}#t=0.1`} muted playsInline preload="metadata" className={className} />
}

export default MediaGrid
