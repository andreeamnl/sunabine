import { useTranslation } from "react-i18next"
import { tKey } from "../../i18n"

// The tab bar: Disponibilitate and Media are for artists only
const TABS = [
  { id: "availability", label: tKey("Disponibilitate"), performerOnly: true },
  { id: "profile", label: tKey("Profil") },
  { id: "media", label: tKey("Media"), performerOnly: true },
  { id: "bookings", label: tKey("Rezervări") },
]

const DashboardTabs = ({ isPerformer, activeTab, onChange }) => {
  const { t } = useTranslation()
  return (
  <div className="border-b relative">
    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[hsl(var(--border))]"></div>
    <nav className="flex overflow-x-auto">
      {TABS.filter((tab) => isPerformer || !tab.performerOnly).map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`relative px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${
            activeTab === tab.id
              ? "text-[hsl(var(--primary))]"
              : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
          }`}
        >
          {t(tab.label)}
          {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[hsl(var(--primary))]"></div>}
        </button>
      ))}
    </nav>
  </div>
  )
}

export default DashboardTabs
