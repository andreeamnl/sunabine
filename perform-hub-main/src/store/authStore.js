import { create } from "zustand"
import axios from "axios"
import { apiErrorMessage } from "../utils/errors"
import i18n from "../i18n"

const API_URL = import.meta.env.VITE_API_URL

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const response = await axios.post(
        `${API_URL}/api/auth/login`,
        { email, password },
        {
          withCredentials: true,
        },
      )

      // Store the token in localStorage
      if (response.data.token) {
        localStorage.setItem("token", response.data.token)
        // Set default authorization header for all future requests
        axios.defaults.headers.common["Authorization"] = `Bearer ${response.data.token}`
      }

      set({ user: response.data.user, isAuthenticated: true, isLoading: false })
      return true
    } catch (error) {
      set({ error: apiErrorMessage(error, i18n.t("Autentificarea a eșuat.")), isLoading: false })
      return false
    }
  },

  // Deletes the logged-in account after checking the password. The session
  // is cleared afterwards by the "account deleted" page (clearSession).
  deleteAccount: async (password) => {
    try {
      await axios.delete(`${API_URL}/api/auth/me`, { data: { password }, withCredentials: true })
      return { ok: true }
    } catch (error) {
      return { ok: false, error: apiErrorMessage(error, i18n.t("Nu am putut șterge contul. Încearcă din nou.")) }
    }
  },

  // Forgets the login on this browser (without asking the server)
  clearSession: () => {
    localStorage.removeItem("token")
    delete axios.defaults.headers.common["Authorization"]
    set({ user: null, isAuthenticated: false, isLoading: false, error: null })
  },

  // Asks for a reset link. The server answers the same whether or not an
  // account exists, so the page always says "check your email".
  requestPasswordReset: async (email) => {
    try {
      await axios.post(`${API_URL}/api/auth/forgot-password`, { email })
      return { ok: true }
    } catch (error) {
      return { ok: false, error: apiErrorMessage(error, i18n.t("Nu am putut trimite linkul. Încearcă din nou.")) }
    }
  },

  // Sets a new password with the token from the emailed link
  resetPassword: async (token, password) => {
    try {
      await axios.post(`${API_URL}/api/auth/reset-password`, { token, password })
      return { ok: true }
    } catch (error) {
      return {
        ok: false,
        linkInvalid: error?.response?.data?.code === "RESET_LINK_INVALID",
        error: apiErrorMessage(error, i18n.t("Nu am putut schimba parola. Încearcă din nou.")),
      }
    }
  },

  register: async (userData) => {
    set({ isLoading: true, error: null })
    try {
      await axios.post(`${API_URL}/api/auth/register`, userData)
      set({ isLoading: false })
      return true
    } catch (error) {
      set({ error: apiErrorMessage(error, i18n.t("Înregistrarea a eșuat.")), isLoading: false })
      return false
    }
  },

  logout: async () => {
    set({ isLoading: true })
    try {
      await axios.post(
        `${API_URL}/api/auth/logout`,
        {},
        {
          withCredentials: true,
        },
      )

      // Remove token from localStorage
      localStorage.removeItem("token")
      // Remove default authorization header
      delete axios.defaults.headers.common["Authorization"]

      set({ user: null, isAuthenticated: false, isLoading: false })
    } catch (error) {
      set({ error: apiErrorMessage(error, i18n.t("Ieșirea din cont a eșuat.")), isLoading: false })
    }
  },

  checkAuth: async () => {
    set({ isLoading: true })
    try {
      const token = localStorage.getItem("token")

      if (!token) {
        set({ user: null, isAuthenticated: false, isLoading: false })
        return
      }

      // Set default authorization header for all future requests
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`

      const response = await axios.get(`${API_URL}/api/auth/me`, {
        withCredentials: true,
        headers: { Authorization: `Bearer ${token}` },
      })

      set({ user: response.data.user, isAuthenticated: true, isLoading: false })
    } catch (error) {
      console.error("Auth check error:", error)
      // Only remove token if it's an authentication error (401 or 403)
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        localStorage.removeItem("token") // Clear invalid token
      }
      set({ user: null, isAuthenticated: false, isLoading: false })
    }
  },
}))
