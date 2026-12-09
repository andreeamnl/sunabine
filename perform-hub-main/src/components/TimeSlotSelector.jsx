import { useState } from "react"
import { useTranslation } from "react-i18next"

// Lets a performer add and remove time slots for one day. Times are in
// 24-hour format ("18:00"), every half hour.
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hour = String(Math.floor(i / 2)).padStart(2, "0")
  return `${hour}:${i % 2 ? "30" : "00"}`
})

const TimeSlotSelector = ({ selectedTimeSlots = [], onChange }) => {
  const { t } = useTranslation()
  const [startTime, setStartTime] = useState("18:00")
  const [endTime, setEndTime] = useState("22:00")
  // Shown under the fields instead of a browser pop-up
  const [problem, setProblem] = useState("")

  const handleAddTimeSlot = () => {
    if (startTime >= endTime) {
      setProblem(t("Ora de sfârșit trebuie să fie după ora de început."))
      return
    }

    const overlaps = selectedTimeSlots.some(
      (slot) =>
        (startTime >= slot.start && startTime < slot.end) ||
        (endTime > slot.start && endTime <= slot.end) ||
        (startTime <= slot.start && endTime >= slot.end),
    )
    if (overlaps) {
      setProblem(t("Intervalul se suprapune cu unul deja adăugat."))
      return
    }

    setProblem("")
    onChange([...selectedTimeSlots, { start: startTime, end: endTime }])
  }

  const handleRemoveTimeSlot = (index) => {
    onChange(selectedTimeSlots.filter((_, i) => i !== index))
  }

  return (
    <div className="time-slot-selector">
      <div className="mb-2 flex flex-col gap-4 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="start-time" className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]">
            {t("De la")}
          </label>
          <select id="start-time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="input">
            {TIME_OPTIONS.map((time) => (
              <option key={`start-${time}`} value={time}>
                {time}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label htmlFor="end-time" className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]">
            {t("Până la")}
          </label>
          <select id="end-time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="input">
            {TIME_OPTIONS.map((time) => (
              <option key={`end-${time}`} value={time}>
                {time}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button type="button" onClick={handleAddTimeSlot} className="btn-primary h-11">
            {t("Adaugă intervalul")}
          </button>
        </div>
      </div>

      {problem && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {problem}
        </p>
      )}

      {selectedTimeSlots.length > 0 && (
        <div className="mt-6">
          <h4 className="mb-3 text-sm font-medium text-[hsl(var(--foreground))]">{t("Intervale adăugate")}</h4>
          <ul className="space-y-3">
            {selectedTimeSlots.map((slot, index) => (
              <li
                key={`${slot.start}-${slot.end}`}
                className="flex items-center justify-between rounded-[calc(var(--radius)-0.25rem)] border bg-[hsl(var(--muted))] p-3"
              >
                <span className="font-medium tabular-nums">
                  {slot.start}–{slot.end}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveTimeSlot(index)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--background))] hover:text-red-500"
                  aria-label={t("Șterge intervalul {{start}}–{{end}}", { start: slot.start, end: slot.end })}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default TimeSlotSelector
