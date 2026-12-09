import { useEffect, useState } from "react"

// The artist's free days and hours while they're being edited in the
// dashboard. Kept by the dashboard itself, so switching tabs doesn't lose
// unsaved changes. Older accounts stored plain date strings, which mean
// "free all day".
export function useAvailabilityEditor(user) {
  const [availabilityData, setAvailabilityData] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([])

  useEffect(() => {
    if (user?.availability) {
      setAvailabilityData(
        user.availability.map((item) => (typeof item === "string" ? { date: item, timeSlots: [] } : item)),
      )
    }
  }, [user])

  // Picking a day in the calendar selects it for editing, adding it first if new
  const handleDateClick = (dateString) => {
    const existing = availabilityData.find((item) => item.date === dateString)
    if (existing) {
      setSelectedDate(dateString)
      setSelectedTimeSlots(existing.timeSlots || [])
    } else {
      setAvailabilityData((previous) => [...previous, { date: dateString, timeSlots: [] }])
      setSelectedDate(dateString)
      setSelectedTimeSlots([])
    }
  }

  const handleTimeSlotChange = (timeSlots) => {
    setSelectedTimeSlots(timeSlots)
    if (selectedDate) {
      setAvailabilityData((previous) =>
        previous.map((item) => (item.date === selectedDate ? { ...item, timeSlots } : item)),
      )
    }
  }

  const handleRemoveDate = (dateToRemove) => {
    setAvailabilityData((previous) => previous.filter((item) => item.date !== dateToRemove))
    if (selectedDate === dateToRemove) {
      setSelectedDate(null)
      setSelectedTimeSlots([])
    }
  }

  const editDate = (item) => {
    setSelectedDate(item.date)
    setSelectedTimeSlots(item.timeSlots || [])
  }

  return {
    availabilityData,
    setAvailabilityData,
    selectedDate,
    selectedTimeSlots,
    handleDateClick,
    handleTimeSlotChange,
    handleRemoveDate,
    editDate,
  }
}
