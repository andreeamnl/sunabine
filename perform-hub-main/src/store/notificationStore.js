import { create } from "zustand"
import axios from "axios"

const API_URL = import.meta.env.VITE_API_URL
const options = { withCredentials: true }

// The bell in the header: how many notifications are unread, and the latest
// ones. Failures are quiet: the badge just stays as it was.
export const useNotificationStore = create((set) => ({
  unread: 0,
  items: [],
  loaded: false,
  loading: false,

  fetchCount: async () => {
    try {
      const response = await axios.get(`${API_URL}/api/notifications/unread-count`, options)
      set({ unread: response.data.unread })
    } catch {
      // keep the current badge
    }
  },

  fetchList: async () => {
    set({ loading: true })
    try {
      const response = await axios.get(`${API_URL}/api/notifications`, options)
      set({ unread: response.data.unread, items: response.data.items, loaded: true, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  // The badge clears at once; the list keeps showing which ones were new
  markAllRead: async () => {
    set({ unread: 0 })
    try {
      await axios.post(`${API_URL}/api/notifications/read`, {}, options)
    } catch {
      // the next check brings the right number back
    }
  },

  reset: () => set({ unread: 0, items: [], loaded: false, loading: false }),
}))
