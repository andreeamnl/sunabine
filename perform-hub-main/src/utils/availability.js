import i18n from "../i18n"

// Availability items are stored either as "YYYY-MM-DD" strings (older data)
// or as { date: "YYYY-MM-DD", timeSlots: [...] }.

export const todayString = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// Dates from today onwards, as "YYYY-MM-DD" strings
export const upcomingDates = (availability = []) =>
  (Array.isArray(availability) ? availability : [])
    .map((item) => (typeof item === "string" ? item : item?.date))
    .filter((date) => typeof date === "string" && date >= todayString())

export const countUpcomingDates = (availability) => upcomingDates(availability).length

// Count of free dates in the current language: "Nicio dată liberă",
// "1 dată liberă", "5 date libere", "20 de date libere" (forms in i18n/ro.js)
export const formatFreeDates = (count) => i18n.t("count.freeDates", { count })
