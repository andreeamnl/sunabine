import { formatFreeDates } from "../utils/availability"

// "3 date libere" with a calendar icon. Shows nothing when a performer has no
// upcoming dates: "no free dates" on every card made the site look empty.
// count: the artist's upcoming free dates (the server sends it with each card)
const FreeDatesBadge = ({ count = 0, className = "", iconClassName = "w-5 h-5 mr-1", textClassName = "" }) => {
  if (!count) return null

  return (
    <div className={`flex items-center ${className}`}>
      <svg className={iconClassName} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span className={textClassName}>{formatFreeDates(count)}</span>
    </div>
  )
}

export default FreeDatesBadge
