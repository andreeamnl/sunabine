import { useTranslation } from "react-i18next"
import Calendar from "../Calendar"
import TimeSlotSelector from "../TimeSlotSelector"
import SaveButton from "./SaveButton"
import { locale } from "../../i18n"

// "2026-12-06" → "dum., 6 dec." / "вс, 6 дек."
const formatDay = (dateString) =>
  dateString
    ? new Date(`${dateString}T12:00:00`).toLocaleDateString(locale(), { weekday: "short", month: "short", day: "numeric" })
    : ""

const StepTitle = ({ number, children }) => (
  <h3 className="text-md font-medium mb-4 inline-flex items-center">
    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[hsl(var(--primary))] text-white text-xs mr-2">
      {number}
    </span>
    {children}
  </h3>
)

const CalendarIcon = () => (
  <div className="relative w-24 h-24 mx-auto mb-4">
    <div className="absolute inset-0 bg-[hsl(var(--muted))] rounded-full animate-pulse-slow"></div>
    <svg className="h-24 w-24 text-[hsl(var(--muted-foreground))] relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  </div>
)

// The artist's availability: pick days in the calendar, set hours for the
// selected day, review the list, then save. The data being edited comes from
// useAvailabilityEditor (kept by the dashboard).
const AvailabilityTab = ({ editor, onSave, saving }) => {
  const { t } = useTranslation()
  const { availabilityData, selectedDate, selectedTimeSlots, handleDateClick, handleTimeSlotChange, handleRemoveDate, editDate } =
    editor

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h2 className="text-2xl font-semibold mb-2 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--secondary))] bg-clip-text text-transparent">
            {t("Setează-ți disponibilitatea")}
          </h2>
          <p className="text-[hsl(var(--muted-foreground))]">{t("Alege zilele și orele în care ești disponibil")}</p>
        </div>
        <div className="mt-4 md:mt-0">
          <SaveButton onClick={onSave} saving={saving} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card p-6 hover-lift">
          <StepTitle number={1}>{t("Alege zilele")}</StepTitle>
          <Calendar availableDates={availabilityData} selectedDate={selectedDate} onDateClick={handleDateClick} selectionMode="edit" />
        </div>

        <div>
          <StepTitle number={2}>{t("Stabilește orele")}</StepTitle>
          {selectedDate ? (
            <div className="card p-6 hover-lift">
              <div className="mb-4 flex items-center">
                <div className="w-3 h-3 rounded-full bg-[hsl(var(--primary))] mr-2"></div>
                <span className="font-medium">{t("Ziua aleasă:")}</span>
                <span className="ml-2 text-[hsl(var(--muted-foreground))]">{formatDay(selectedDate)}</span>
              </div>
              <TimeSlotSelector selectedTimeSlots={selectedTimeSlots} onChange={handleTimeSlotChange} />
            </div>
          ) : (
            <div className="card p-6 flex flex-col items-center justify-center text-center h-full hover-lift">
              <div className="relative w-24 h-24 mb-4">
                <div className="absolute inset-0 bg-[hsl(var(--muted))] rounded-full animate-pulse-slow"></div>
                <svg
                  className="h-24 w-24 text-[hsl(var(--muted-foreground))] relative z-10"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <p className="text-[hsl(var(--muted-foreground))]">{t("Alege o zi din calendar ca să adaugi ore.")}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-10">
        <StepTitle number={3}>{t("Zilele tale libere")}</StepTitle>
        {availabilityData.length > 0 ? (
          <div className="card divide-y">
            {availabilityData.map((item) => (
              <div key={item.date} className="p-4 flex flex-col sm:flex-row sm:items-start hover:bg-[hsl(var(--muted))] transition-colors">
                <div className="flex-1">
                  <div className="flex items-center">
                    <span className="font-medium">{formatDay(item.date)}</span>
                    <button
                      onClick={() => handleRemoveDate(item.date)}
                      className="ml-2 text-[hsl(var(--muted-foreground))] hover:text-red-500 transition-colors p-1 rounded-full hover:bg-[hsl(var(--muted))]"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  {item.timeSlots && item.timeSlots.length > 0 ? (
                    <div className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
                      <span className="font-medium text-[hsl(var(--foreground))]">{t("Intervale:")}</span>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {item.timeSlots.map((slot, index) => (
                          <span key={index} className="badge bg-[hsl(var(--secondary))] bg-opacity-20 text-[#ffffff]">
                            {slot.start}–{slot.end}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">{t("Fără intervale (liber toată ziua)")}</div>
                  )}
                </div>
                <button
                  onClick={() => editDate(item)}
                  className="mt-3 sm:mt-0 text-sm text-[hsl(var(--primary))] hover:text-[hsl(var(--primary-dark))] transition-colors"
                >
                  {t("Modifică orele")}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center">
            <CalendarIcon />
            <p className="text-[hsl(var(--muted-foreground))] mb-4">
              {t("Nicio zi aleasă. Apasă în calendar pe zilele în care ești disponibil.")}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default AvailabilityTab
