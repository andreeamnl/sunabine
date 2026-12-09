import { useEffect, useState } from "react"
import { IMAGE_WIDTHS, optimizedImage } from "../utils/images"

const WIDTH_FOR_VARIANT = { avatar: IMAGE_WIDTHS.avatar, cover: IMAGE_WIDTHS.card, banner: IMAGE_WIDTHS.banner }

// Brand-friendly gradients. Each performer always gets the same one, picked
// from their name, so the fallbacks look intentional rather than random.
const GRADIENTS = [
  "from-rose-600 to-orange-400",
  "from-fuchsia-600 to-rose-500",
  "from-red-600 to-amber-500",
  "from-pink-600 to-violet-600",
  "from-orange-500 to-rose-600",
]

const gradientFor = (name = "") =>
  GRADIENTS[[...name].reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 0) % GRADIENTS.length]

const initialsOf = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "?"

// Shows a performer's photo, or a gradient with their initials when there is
// no photo or it fails to load. Fills its container.
//   variant="cover"  – card images (large, faint initials)
//   variant="avatar" – round profile pictures (bold initials)
//   variant="banner" – wide profile banners (gradient only; the avatar on top
//                      already shows the initials)
// priority: the photo is among the first things on screen (a profile's
// banner, the first cards of a list): load it right away, before others.
const PerformerImage = ({
  src,
  name = "",
  alt,
  variant = "cover",
  imgClassName = "w-full h-full object-cover",
  priority = variant === "banner",
}) => {
  const [failed, setFailed] = useState(false)

  // A new photo (e.g. just uploaded) gets a fresh chance to load
  useEffect(() => setFailed(false), [src])

  if (src && !failed) {
    return (
      <img
        src={optimizedImage(src, WIDTH_FOR_VARIANT[variant] ?? IMAGE_WIDTHS.card)}
        alt={alt ?? name}
        className={imgClassName}
        loading={priority ? "eager" : "lazy"}
        // Lowercase on purpose: React 18 passes it to the browser as-is
        // eslint-disable-next-line react/no-unknown-property
        fetchpriority={priority ? "high" : undefined}
        decoding="async"
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <div
      role="img"
      aria-label={alt ?? name}
      className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${gradientFor(name)}`}
    >
      {variant !== "banner" && (
        <span
          className={
            variant === "avatar"
              ? "text-2xl font-bold text-white select-none"
              : "text-7xl font-bold tracking-wider text-white/40 select-none"
          }
        >
          {initialsOf(name)}
        </span>
      )}
    </div>
  )
}

export default PerformerImage
