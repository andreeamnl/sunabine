import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import { usePerformerStore } from "../store/performerStore"
import BookingsList from "../components/BookingsList"
import MediaManager from "../components/MediaManager"
import AvailabilityTab from "../components/dashboard/AvailabilityTab"
import DashboardHeader from "../components/dashboard/DashboardHeader"
import DashboardMessages from "../components/dashboard/DashboardMessages"
import DashboardShortcuts from "../components/dashboard/DashboardShortcuts"
import DashboardTabs from "../components/dashboard/DashboardTabs"
import ProfileTab from "../components/dashboard/ProfileTab"
import { useAvailabilityEditor } from "../hooks/useAvailabilityEditor"
import { useProfileEditor } from "../hooks/useProfileEditor"
import { usePageMeta } from "../hooks/usePageMeta"
import { todayString, upcomingDates } from "../utils/availability"

// The logged-in person's dashboard. Artists get four tabs (availability,
// profile, photos and videos, bookings); clients get profile and bookings.
// The pieces live in components/dashboard/; the data being edited is kept
// here (via the two editor hooks), so switching tabs never loses changes.
const Dashboard = () => {
  const { t } = useTranslation()
  usePageMeta({ title: t("Panoul tău"), noindex: true })
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuthStore()
  const { updateAvailability, updateProfile, isLoading: saving } = usePerformerStore()
  const isPerformer = user?.role === "performer"

  const availability = useAvailabilityEditor(user)
  const profile = useProfileEditor(user)

  const [activeTab, setActiveTab] = useState("bookings")
  const tabsRef = useRef(null)
  const [success, setSuccess] = useState("")
  const [successVisible, setSuccessVisible] = useState(false)
  const [error, setError] = useState("")

  // Not logged in on this browser: go to the login page
  useEffect(() => {
    if (!localStorage.getItem("token")) navigate("/login")
  }, [user, navigate])

  const openTab = (tab) => {
    setActiveTab(tab)
    tabsRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  // The green message fades out after 3 seconds
  const showSuccess = (message) => {
    setSuccess(message)
    setSuccessVisible(true)
    setTimeout(() => {
      setSuccessVisible(false)
      setTimeout(() => setSuccess(""), 300)
    }, 3000)
  }

  const saveFailed = (fallback) => setError(usePerformerStore.getState().error || fallback)

  const handleSaveAvailability = async () => {
    setError("")
    // Past dates are no use to clients and the server rejects them, so only
    // upcoming dates are saved
    const upcoming = availability.availabilityData.filter((item) => item.date >= todayString())
    if (await updateAvailability(upcoming)) {
      availability.setAvailabilityData(upcoming)
      showSuccess(t("Disponibilitatea a fost salvată."))
    } else {
      saveFailed(t("Nu am putut salva disponibilitatea."))
    }
  }

  const handleSaveProfile = async () => {
    setError("")
    if (await updateProfile(profile.profileData)) showSuccess(t("Profilul a fost salvat."))
    else saveFailed(t("Nu am putut salva profilul."))
  }

  // Photos and videos are saved as soon as they're published, moved or deleted
  const handleSaveMedia = async (media) => {
    setError("")
    const saved = await updateProfile({ media })
    if (saved) {
      profile.setMedia(media)
      showSuccess(t("Fotografiile și videoclipurile au fost salvate."))
    } else {
      saveFailed(t("Nu am putut salva fotografiile și videoclipurile."))
    }
    return saved
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="flex justify-center items-center space-x-2">
            <div className="w-4 h-4 rounded-full bg-[hsl(var(--primary))] animate-pulse"></div>
            <div className="w-4 h-4 rounded-full bg-[hsl(var(--secondary))] animate-pulse delay-150"></div>
            <div className="w-4 h-4 rounded-full bg-[hsl(var(--accent))] animate-pulse delay-300"></div>
          </div>
          <p className="mt-4 text-[hsl(var(--muted-foreground))]">{t("Se încarcă panoul…")}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 relative">
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-1/3 h-1/2 bg-[hsl(var(--primary))] opacity-5 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-0 left-0 w-1/4 h-1/3 bg-[hsl(var(--secondary))] opacity-5 rounded-full blur-3xl -z-10"></div>

      <div className="max-w-7xl mx-auto">
        <DashboardHeader name={user?.name} profileData={profile.profileData} isPerformer={isPerformer} />

        <DashboardMessages
          success={success}
          successVisible={successVisible}
          error={error}
          onCloseError={() => setError("")}
        />

        <DashboardShortcuts
          isPerformer={isPerformer}
          freeDates={upcomingDates(availability.availabilityData).length}
          mediaCount={profile.profileData.media?.length || 0}
          onOpen={openTab}
        />

        {user?.isAdmin && (
          <Link
            to="/stats"
            className="link-plain mb-6 flex items-center justify-between rounded-[var(--radius)] border bg-white p-4 shadow-sm hover:border-[hsl(var(--primary))]"
          >
            <span>
              <span className="block font-semibold text-[hsl(var(--foreground))]">{t("Cifrele SunăBine")}</span>
              <span className="block text-sm text-[hsl(var(--muted-foreground))]">
                {t("Artiști, clienți și rezervări, săptămână de săptămână (vizibil doar pentru echipă)")}
              </span>
            </span>
            <span aria-hidden="true" className="text-xl text-[hsl(var(--primary))]">
              →
            </span>
          </Link>
        )}

        <div
          ref={tabsRef}
          className="card overflow-hidden transition-all duration-700 delay-200 transform translate-y-0 opacity-100"
        >
          <DashboardTabs isPerformer={isPerformer} activeTab={activeTab} onChange={setActiveTab} />

          <div className="p-6 md:p-8">
            {activeTab === "availability" && isPerformer && (
              <AvailabilityTab editor={availability} onSave={handleSaveAvailability} saving={saving} />
            )}

            {activeTab === "profile" && (
              <ProfileTab
                editor={profile}
                name={user?.name}
                isPerformer={isPerformer}
                onSave={handleSaveProfile}
                saving={saving}
              />
            )}

            {activeTab === "media" && isPerformer && (
              <div>
                <h2 className="mb-2 text-2xl font-semibold">{t("Fotografii și videoclipuri")}</h2>
                <MediaManager
                  media={profile.profileData.media || []}
                  name={user?.name}
                  avatar={profile.profileData.profileImage}
                  onSave={handleSaveMedia}
                />
              </div>
            )}

            {activeTab === "bookings" && (
              <div>
                <BookingsList />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
