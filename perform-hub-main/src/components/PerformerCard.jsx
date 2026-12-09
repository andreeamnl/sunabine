import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import PerformerImage from "./PerformerImage"
import FreeDatesBadge from "./FreeDatesBadge"
import { formatLocation } from "../utils/text"
import { genreLabel } from "../utils/labels"
import { profilePath } from "../utils/paths"

// One performer in a grid (home page and browse page share it, so they look
// the same). The name link is stretched over the whole card, so clicking
// anywhere opens the profile while screen readers hear just the name.
// priority: one of the first cards on screen, whose photo should load first
const PerformerCard = ({ performer, priority = false }) => {
  const { t } = useTranslation()
  return (
  <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius)] border bg-[hsl(var(--card))] shadow-sm transition-shadow duration-200 hover:shadow-lg">
    <div className="relative aspect-[4/3] overflow-hidden bg-[hsl(var(--muted))]">
      <PerformerImage
        src={performer.profileImage}
        name={performer.name}
        priority={priority}
        imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {performer.genre && (
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[hsl(var(--foreground))] shadow-sm">
          {genreLabel(performer.genre)}
        </span>
      )}
    </div>

    <div className="flex flex-1 flex-col p-5">
      <h3 className="text-lg font-semibold leading-snug">
        <Link
          to={profilePath(performer._id)}
          className="link-plain text-[hsl(var(--foreground))] after:absolute after:inset-0 after:content-['']"
        >
          {performer.name}
        </Link>
      </h3>

      <p className="mt-1 flex items-center text-sm text-[hsl(var(--muted-foreground))]">
        <svg className="mr-1 h-4 w-4 flex-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        {formatLocation(performer.location) || t("Moldova")}
      </p>

      {performer.bio && (
        <p className="mt-3 line-clamp-2 text-sm text-[hsl(var(--foreground))]/80">{performer.bio}</p>
      )}

      <FreeDatesBadge
        count={performer.freeDates}
        className="mt-auto pt-4 text-sm font-medium text-[hsl(var(--primary))]"
        iconClassName="mr-1.5 h-4 w-4"
      />
    </div>
  </article>
  )
}

export default PerformerCard
