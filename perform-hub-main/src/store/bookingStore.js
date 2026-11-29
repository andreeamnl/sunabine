import { create } from "zustand"
import axios from "axios"
import { apiErrorMessage } from "../utils/errors"

const API_URL = import.meta.env.VITE_API_URL

const useBookingStore = create((set, get) => ({
  bookings: [],
  isLoading: false,
  error: null,

  // Create a new booking
  createBooking: async (bookingData) => {
    set({ isLoading: true, error: null })
    try {
      const token = localStorage.getItem("token")
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
      }

      console.log("Creating booking with token:", token ? "Token exists" : "No token")
      const response = await axios.post(`${API_URL}/api/bookings`, bookingData, config)

      // Add the new booking to the store
      set((state) => ({
        bookings: [response.data.booking, ...state.bookings],
        isLoading: false,
      }))

      return response.data.booking
    } catch (error) {
      const errorMessage = apiErrorMessage(error, "Nu am putut trimite cererea.")
      set({ error: errorMessage, isLoading: false })
      throw new Error(errorMessage)
    }
  },

  // Fetch bookings for a client
  fetchClientBookings: async () => {
    set({ isLoading: true, error: null })
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        throw new Error("Autentifică-te pentru a continua.")
      }

      console.log("Fetching client bookings with token:", token ? "Token exists" : "No token")
      const response = await axios.get(`${API_URL}/api/bookings/client`, {
        withCredentials: true,
        headers: { Authorization: `Bearer ${token}` },
      })

      console.log("Client bookings response:", response.data)
      set({ bookings: response.data, isLoading: false })
      return response.data
    } catch (error) {
      console.error("Error fetching client bookings:", error)
      const errorMessage = apiErrorMessage(error, "Nu am putut încărca rezervările.")
      set({ error: errorMessage, isLoading: false })
      return []
    }
  },

  // Fetch bookings for a performer
  fetchPerformerBookings: async () => {
    set({ isLoading: true, error: null })
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        throw new Error("Autentifică-te pentru a continua.")
      }

      const response = await axios.get(`${API_URL}/api/bookings/performer`, {
        withCredentials: true,
        headers: { Authorization: `Bearer ${token}` },
      })

      console.log("Performer bookings response:", response.data)
      set({ bookings: response.data, isLoading: false })
      return response.data
    } catch (error) {
      console.error("Error fetching performer bookings:", error)
      const errorMessage = apiErrorMessage(error, "Nu am putut încărca rezervările.")
      set({ error: errorMessage, isLoading: false })
      return []
    }
  },

  // Update booking status (confirm/reject)
  updateBookingStatus: async (bookingId, status) => {
    set({ isLoading: true, error: null })
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        throw new Error("Autentifică-te pentru a continua.")
      }

      const response = await axios.put(
        `${API_URL}/api/bookings/${bookingId}/status`,
        { status },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${token}` },
        },
      )

      // Update the booking in the store
      set((state) => ({
        bookings: state.bookings.map((booking) =>
          booking._id === bookingId ? { ...booking, status } : booking,
        ),
        isLoading: false,
      }))

      return response.data
    } catch (error) {
      const errorMessage = apiErrorMessage(error, "Nu am putut actualiza rezervarea.")
      // Not stored as the list-level `error`: the caller shows it in its
      // confirmation dialog, and storing it too made it appear twice
      set({ isLoading: false })
      throw new Error(errorMessage)
    }
  },

  // Cancel a booking
  // reason: required when a performer cancels a confirmed booking
  cancelBooking: async (bookingId, reason) => {
    set({ isLoading: true, error: null })
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        throw new Error("Autentifică-te pentru a continua.")
      }

      const response = await axios.put(
        `${API_URL}/api/bookings/${bookingId}/cancel`,
        reason ? { reason } : {},
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${token}` },
        },
      )

      // Update the booking in the store
      set((state) => ({
        bookings: state.bookings.map((booking) =>
          booking._id === bookingId ? { ...booking, status: "canceled" } : booking,
        ),
        isLoading: false,
      }))

      return response.data
    } catch (error) {
      const errorMessage = apiErrorMessage(error, "Nu am putut anula rezervarea.")
      // Shown in the confirmation dialog only (see updateBookingStatus)
      set({ isLoading: false })
      throw new Error(errorMessage)
    }
  },

  // Check if a time slot is already booked
  checkTimeSlotAvailability: async (performerId, date, timeSlot) => {
    set({ isLoading: true, error: null })
    try {
      const response = await axios.get(
        `${API_URL}/api/bookings/availability?performerId=${performerId}&date=${date}&startTime=${timeSlot.start}&endTime=${timeSlot.end}`,
      )

      set({ isLoading: false })
      return response.data.available
    } catch (error) {
      const errorMessage = apiErrorMessage(error, "Nu am putut verifica disponibilitatea.")
      set({ error: errorMessage, isLoading: false })
      return false
    }
  },

  // Clear error
  clearError: () => set({ error: null }),
}))

export default useBookingStore
