import { useTranslation } from "react-i18next"
import DeleteAccount from "../DeleteAccount"
import PerformerImage from "../PerformerImage"
import PhotoPicker from "../PhotoPicker"
import SaveButton from "./SaveButton"
import { GENRES } from "../../utils/labels"

// The small icon inside a text field
const FieldIcon = ({ d, extra }) => (
  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
    <svg className="h-5 w-5 text-[hsl(var(--muted-foreground))]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={d} />
      {extra && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={extra} />}
    </svg>
  </div>
)

const MUSIC_ICON =
  "M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
const PIN_ICON = "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
const PIN_DOT = "M15 11a3 3 0 11-6 0 3 3 0 016 0z"
const PHONE_ICON =
  "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"

// Profile details (description, genre, city, phone), the profile picture and
// banner, and at the bottom, deleting the account. The data being edited
// comes from useProfileEditor (kept by the dashboard).
const ProfileTab = ({ editor, name, isPerformer, onSave, saving }) => {
  const { t } = useTranslation()
  const { profileData, handleProfileChange, setProfileImage, setBannerImage } = editor

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h2 className="text-2xl font-semibold mb-2 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--secondary))] bg-clip-text text-transparent">
            {t("Editează-ți profilul")}
          </h2>
          <p className="text-[hsl(var(--muted-foreground))]">
            {isPerformer
              ? t("Actualizează-ți informațiile de interpret, care vor fi afișate potențialilor clienți.")
              : t("Actualizează-ți informațiile de utilizator, care vor fi afișate celorlalți.")}
          </p>
        </div>
        <div className="mt-4 md:mt-0">
          <SaveButton onClick={onSave} saving={saving} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="card p-6 hover-lift">
          <h3 className="text-lg font-medium mb-4">{t("Informații de bază")}</h3>

          <div className="space-y-4">
            {isPerformer && (
              <div>
                <label htmlFor="bio" className="block text-sm font-medium mb-2">
                  {t("Despre tine")}
                </label>
                <div className="relative">
                  <textarea
                    id="bio"
                    name="bio"
                    rows={4}
                    maxLength={500}
                    value={profileData.bio}
                    onChange={handleProfileChange}
                    className="input min-h-[120px]"
                    placeholder={t("Ce cântați, la ce evenimente, de cât timp…")}
                  />
                  <div className="absolute bottom-2 right-2 text-xs text-[hsl(var(--muted-foreground))]">
                    {profileData.bio.length}/500
                  </div>
                </div>
              </div>
            )}

            {isPerformer && (
              <div>
                <label htmlFor="genre" className="block text-sm font-medium mb-2">
                  {t("Gen muzical")}
                </label>
                <div className="relative">
                  <select id="genre" name="genre" value={profileData.genre} onChange={handleProfileChange} className="input pl-10">
                    <option value="">{t("Alege genul")}</option>
                    {Object.entries(GENRES).map(([value, label]) => (
                      <option key={value} value={value}>
                        {t(label)}
                      </option>
                    ))}
                  </select>
                  <FieldIcon d={MUSIC_ICON} />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="location" className="block text-sm font-medium mb-2">
                {t("Oraș")}
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={profileData.location}
                  onChange={handleProfileChange}
                  className="input pl-10"
                  placeholder={t("De exemplu: Chișinău")}
                />
                <FieldIcon d={PIN_ICON} extra={PIN_DOT} />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium mb-2">
                {t("Telefon")}
              </label>
              <div className="relative">
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={profileData.phone}
                  onChange={handleProfileChange}
                  className="input pl-10"
                  placeholder="069 123 456"
                />
                <FieldIcon d={PHONE_ICON} />
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6 hover-lift">
          <h3 className="text-lg font-medium mb-4">{t("Imagini de profil")}</h3>

          <div className="space-y-6">
            <div>
              <label htmlFor="profileImage" className="block text-sm font-medium mb-3">
                {t("Poză de profil")}
              </label>
              <div className="flex items-center space-x-4">
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-[hsl(var(--primary))] bg-[hsl(var(--muted))]">
                  {profileData.profileImage ? (
                    <PerformerImage src={profileData.profileImage} name={name} alt={t("Previzualizare poză de profil")} variant="avatar" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-[hsl(var(--muted-foreground))]">
                      <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <PhotoPicker
                  label={profileData.profileImage ? t("Schimbă poza") : t("Alege o poză")}
                  title={t("Poză de profil")}
                  aspect={1}
                  round
                  onUploaded={setProfileImage}
                />
              </div>
              <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">{t("Sugestie: imagine pătrată, minim 300x300 pixeli.")}</p>
            </div>

            {isPerformer && (
              <div>
                <label htmlFor="bannerImage" className="block text-sm font-medium mb-3">
                  {t("Poză banner")}
                </label>
                <div className="flex flex-col space-y-4">
                  <div className="relative w-full h-32 rounded-md overflow-hidden border border-[hsl(var(--border))] bg-[hsl(var(--muted))]">
                    {profileData.bannerImage ? (
                      <PerformerImage src={profileData.bannerImage} name={name} alt={t("Previzualizare banner")} variant="banner" />
                    ) : (
                      <div className="flex items-center justify-center h-full text-[hsl(var(--muted-foreground))]">
                        <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div>
                    <PhotoPicker
                      label={profileData.bannerImage ? t("Schimbă bannerul") : t("Alege un banner")}
                      title={t("Poză banner")}
                      aspect={3}
                      onUploaded={setBannerImage}
                    />
                  </div>
                </div>
                <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">{t("Sugestie: Imagine lată, de cel puțin 1200x400 pixeli.")}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <DeleteAccount isPerformer={isPerformer} />
    </div>
  )
}

export default ProfileTab
