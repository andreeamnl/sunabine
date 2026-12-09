import { useTranslation } from "react-i18next"

// The cards under the banner: free dates and photos (artists only) and
// bookings, each opening its tab
const Arrow = () => (
  <svg className="ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
)

const DashboardShortcuts = ({ isPerformer, freeDates, mediaCount, onOpen }) => {
  const { t } = useTranslation()
  return (
  <div
    className={`grid grid-cols-1 md:grid-cols-${isPerformer ? "4" : "3"} gap-6 mb-10 transition-all duration-700 delay-100 transform translate-y-0 opacity-100`}
  >
    {isPerformer && (
      <div className="card p-6 hover-lift">
        <div className="flex items-center">
          <div className="h-12 w-12 rounded-full bg-[hsl(var(--primary))] bg-opacity-10 flex items-center justify-center text-[#ffffff]">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <div className="ml-4">
            <h3 className="text-sm font-medium text-[hsl(var(--muted-foreground))]">{t("Date libere")}</h3>
            <p className="text-2xl font-bold">{freeDates}</p>
          </div>
        </div>
        <button
          onClick={() => onOpen("availability")}
          className="mt-4 text-sm text-[hsl(var(--primary))] hover:text-[hsl(var(--primary-dark))] flex items-center"
        >
          {t("Gestionează disponibilitatea")}
          <Arrow />
        </button>
      </div>
    )}

    {isPerformer && (
      <div className="card p-6 hover-lift">
        <div className="flex items-center">
          <div className="h-12 w-12 rounded-full bg-[hsl(var(--accent))] bg-opacity-10 flex items-center justify-center text-[#ffffff]">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <div className="ml-4">
            <h3 className="text-sm font-medium text-[hsl(var(--muted-foreground))]">{t("Foto și video")}</h3>
            <p className="text-2xl font-bold">{mediaCount}</p>
          </div>
        </div>
        <button
          onClick={() => onOpen("media")}
          className="mt-4 text-sm text-[hsl(var(--accent))] hover:text-[hsl(var(--accent-dark))] flex items-center"
        >
          {t("Gestionează foto și video")}
          <Arrow />
        </button>
      </div>
    )}

    <div className="card p-6 hover-lift">
      <div className="flex items-center">
        <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
        </div>
        <div className="ml-4">
          <h3 className="text-sm font-medium text-[hsl(var(--muted-foreground))]">{t("Rezervări")}</h3>
          <p className="text-2xl font-bold">{t("Vezi")}</p>
        </div>
      </div>
      <button onClick={() => onOpen("bookings")} className="mt-4 text-sm text-green-600 hover:text-green-700 flex items-center">
        {t("Vezi rezervările")}
        <Arrow />
      </button>
    </div>
  </div>
  )
}

export default DashboardShortcuts
