import { useTranslation } from "react-i18next"
import PerformerImage from "../PerformerImage"
import { genreLabel } from "../../utils/labels"
import { formatLocation } from "../../utils/text"

// The red banner at the top of the dashboard: photo, name, genre (or
// "Client") and city
const DashboardHeader = ({ name, profileData, isPerformer }) => {
  const { t } = useTranslation()
  return (
  <div className="relative overflow-hidden rounded-2xl mb-10 transition-all duration-700 transform translate-y-0 opacity-100">
    <div className="h-48 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--secondary))] relative">
      <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end">
        <div className="mr-6">
          <div className="h-24 w-24 rounded-full border-4 border-white shadow-lg overflow-hidden bg-white">
            <PerformerImage src={profileData.profileImage} name={name} variant="avatar" />
          </div>
        </div>
        <div className="text-white">
          <h1 className="text-3xl font-bold">{name}</h1>
          <div className="flex items-center mt-2">
            {isPerformer ? (
              <span className="badge bg-white/20 text-white backdrop-blur-sm mr-2">
                {profileData.genre ? genreLabel(profileData.genre) : t("Fără gen")}
              </span>
            ) : (
              <span className="badge bg-white/20 text-white backdrop-blur-sm mr-2">{t("Client")}</span>
            )}
            <span className="text-sm text-white/80">{formatLocation(profileData.location) || t("Fără oraș")}</span>
          </div>
        </div>
      </div>

      {/* Decorative circles */}
      <div className="absolute top-4 right-4 w-20 h-20 rounded-full border-2 border-white/10"></div>
      <div className="absolute top-10 left-10 w-12 h-12 rounded-full border-2 border-white/10"></div>
    </div>
  </div>
  )
}

export default DashboardHeader
