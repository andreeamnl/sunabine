import { useEffect, useState } from "react"

const EMPTY_PROFILE = {
  bio: "",
  genre: "",
  location: "",
  phone: "",
  profileImage: null,
  bannerImage: null,
  media: [],
}

// The profile fields while they're being edited in the dashboard, filled
// from the logged-in user. Kept by the dashboard itself, so switching tabs
// doesn't lose unsaved changes.
export function useProfileEditor(user) {
  const [profileData, setProfileData] = useState(EMPTY_PROFILE)

  useEffect(() => {
    if (user) {
      setProfileData({
        bio: user.bio || "",
        genre: user.genre || "",
        location: user.location || "",
        phone: user.phone || "",
        profileImage: user.profileImage || null,
        bannerImage: user.bannerImage || null,
        media: user.media || [],
      })
    }
  }, [user])

  const update = (changes) => setProfileData((previous) => ({ ...previous, ...changes }))

  return {
    profileData,
    handleProfileChange: (event) => update({ [event.target.name]: event.target.value }),
    setProfileImage: (url) => update({ profileImage: url }),
    setBannerImage: (url) => update({ bannerImage: url }),
    setMedia: (media) => update({ media }),
  }
}
