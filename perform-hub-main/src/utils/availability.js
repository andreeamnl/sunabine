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

// Romanian count of free dates: "Nicio dată liberă", "1 dată liberă",
// "5 date libere", "20 de date libere" (Romanian adds "de" from 20 upwards,
// except for numbers ending in 01–19)
export function formatFreeDates(count) {
  if (count === 0) return "Nicio dată liberă"
  if (count === 1) return "1 dată liberă"
  const lastTwoDigits = count % 100
  return lastTwoDigits >= 1 && lastTwoDigits <= 19 ? `${count} date libere` : `${count} de date libere`
}
