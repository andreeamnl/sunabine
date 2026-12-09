import { create } from "zustand"
import axios from "axios"
import { apiErrorMessage } from "../utils/errors"
import i18n from "../i18n"

const API_URL = import.meta.env.VITE_API_URL

export const usePerformerStore = create((set, get) => ({
  currentPerformer: null,
  isLoading: false,
  error: null,
  // The home page's six artists (GET /api/performers/featured)
  featured: [],
  featuredLoaded: false,
  // The genre and city filters' choices (GET /api/performers/filters)
  filterOptions: { genres: [], cities: [] },

  fetchFeatured: async () => {
    try {
      const response = await axios.get(`${API_URL}/api/performers/featured`)
      set({ featured: response.data.items, featuredLoaded: true })
    } catch (error) {
      console.error("Error fetching featured performers:", error)
      set({ featuredLoaded: true })
    }
  },

  fetchFilterOptions: async () => {
    try {
      const response = await axios.get(`${API_URL}/api/performers/filters`)
      set({ filterOptions: response.data })
    } catch (error) {
      console.error("Error fetching filter options:", error)
    }
  },

  // One page of the artists list; the artists page keeps the results itself.
  // params: { q, gen, oras, data, sort, page, limit }
  searchPerformers: async (params) => {
    const response = await axios.get(`${API_URL}/api/performers/search`, { params })
    return response.data
  },

  fetchPerformerById: async (id) => {
    // Clear the previous performer, so another profile is never shown while
    // this one loads or if it fails to load
    set({ isLoading: true, error: null, currentPerformer: null })
    try {
      const response = await axios.get(`${API_URL}/api/performers/${id}`)
      set({ currentPerformer: response.data, isLoading: false })
    } catch (error) {
      set({
        error: apiErrorMessage(error, i18n.t("Nu am putut încărca profilul artistului.")),
        currentPerformer: null,
        isLoading: false,
      })
      console.error("Error fetching performer by ID:", error)
    }
  },

  updateAvailability: async (dates) => {
    set({ isLoading: true, error: null })
    try {
      await axios.post(
        `${API_URL}/api/performers/availability`,
        { dates },
        { withCredentials: true },
      )

      // Update the current performer in the store if it exists
      const currentPerformer = get().currentPerformer
      if (currentPerformer) {
        set({
          currentPerformer: {
            ...currentPerformer,
            availability: dates,
          },
        })
      }

      set({ isLoading: false })
      return true
    } catch (error) {
      set({
        error: apiErrorMessage(error, i18n.t("Nu am putut salva disponibilitatea.")),
        isLoading: false,
      })
      console.error("Error updating availability:", error)
      return false
    }
  },

  updateProfile: async (profileData) => {
    set({ isLoading: true, error: null })
    try {
      // Use a direct JSON payload instead of FormData since we're using Cloudinary
      const response = await axios.put(`${API_URL}/api/performers/profile`, profileData, {
        withCredentials: true,
      })

      // Update the current performer in the store
      set({
        currentPerformer: response.data.user,
        isLoading: false,
      })

      return true
    } catch (error) {
      set({
        error: apiErrorMessage(error, i18n.t("Nu am putut salva profilul.")),
        isLoading: false,
      })
      console.error("Error updating profile:", error)
      return false
    }
  },
}))
