// The tab bar: Disponibilitate and Media are for artists only
const TABS = [
  { id: "availability", label: "Disponibilitate", performerOnly: true },
  { id: "profile", label: "Profil" },
  { id: "media", label: "Media", performerOnly: true },
  { id: "bookings", label: "Rezervări" },
]

const DashboardTabs = ({ isPerformer, activeTab, onChange }) => (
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
          {tab.label}
          {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[hsl(var(--primary))]"></div>}
        </button>
      ))}
    </nav>
  </div>
)

export default DashboardTabs
