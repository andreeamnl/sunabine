import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useAuthStore } from "../store/authStore"
import useBookingStore from "../store/bookingStore"
import { eventTypeLabel, statusLabel } from "../utils/labels"
import { locale } from "../i18n"

// Clients can cancel online until this many hours before the event (same rule as the API)
const CLIENT_CANCEL_NOTICE_HOURS = 48

const hoursUntil = (booking) =>
  (new Date(`${booking.date}T${booking.timeSlot?.start || "00:00"}:00`) - new Date()) / 36e5

const BookingsList = () => {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const {
    bookings,
    isLoading,
    error,
    fetchClientBookings,
    fetchPerformerBookings,
    updateBookingStatus,
    cancelBooking,
  } = useBookingStore()

  const [activeTab, setActiveTab] = useState("upcoming")
  const [statusFilter, setStatusFilter] = useState("all")
  const [confirmAction, setConfirmAction] = useState(null)
  const [expandedBookingId, setExpandedBookingId] = useState(null)

  const loadBookings = useCallback(async () => {
    if (!user) return

    try {
      if (user.role === "performer") {
        await fetchPerformerBookings()
      } else {
        await fetchClientBookings()
      }
    } catch (error) {
      // The store keeps the (Romanian) message, shown above the list
      console.error("Error loading bookings:", error)
    }
  }, [user, fetchPerformerBookings, fetchClientBookings])

  useEffect(() => {
    loadBookings()

    // Reload bookings every 30 seconds to catch any updates
    const interval = setInterval(loadBookings, 30000)

    return () => clearInterval(interval)
  }, [loadBookings])

  // Message shown in the confirmation dialog when the server refuses an action
  // (e.g. cancelling less than 48 hours before the event)
  const [actionError, setActionError] = useState(null)
  // Reason a performer gives when canceling a confirmed booking
  const [cancelReason, setCancelReason] = useState("")

  const openConfirm = (action) => {
    setActionError(null)
    setCancelReason("")
    setConfirmAction(action)
  }

  const closeConfirm = () => {
    setActionError(null)
    setConfirmAction(null)
  }

  const handleStatusUpdate = async (bookingId, status) => {
    try {
      await updateBookingStatus(bookingId, status)
      closeConfirm()
    } catch (error) {
      setActionError(error.message)
    }
  }

  const handleCancelBooking = async (bookingId, reason) => {
    try {
      await cancelBooking(bookingId, reason)
      closeConfirm()
    } catch (error) {
      setActionError(error.message)
    }
  }

  const toggleExpand = (bookingId) => {
    setExpandedBookingId(expandedBookingId === bookingId ? null : bookingId)
  }

  // "2026-12-06" → "dum., 6 dec. 2026" / "вс, 6 дек. 2026 г."
  const formatDate = (dateString) => {
    try {
      return new Intl.DateTimeFormat(locale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(
        new Date(`${dateString}T12:00:00`),
      )
    } catch {
      return dateString
    }
  }

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "confirmed":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      case "canceled":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const isUpcoming = (booking) => {
    const bookingDate = new Date(booking.date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return bookingDate >= today && booking.status !== "canceled" && booking.status !== "rejected"
  }

  const isPast = (booking) => {
    const bookingDate = new Date(booking.date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return bookingDate < today || booking.status === "canceled" || booking.status === "rejected"
  }

  const filteredBookings = bookings.filter((booking) => {
    // First filter by tab (upcoming/past)
    if (activeTab === "upcoming" && !isUpcoming(booking)) return false
    if (activeTab === "past" && !isPast(booking)) return false

    // Then filter by status if a specific status is selected
    if (statusFilter !== "all" && booking.status !== statusFilter) return false

    return true
  })

  // Spinner only for the first load. Afterwards (actions, the 30-second
  // refresh) keep showing the list, so it doesn't blink away and back.
  if (isLoading && bookings.length === 0) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="flex space-x-2">
          <div className="w-3 h-3 bg-[hsl(var(--primary))] rounded-full animate-bounce"></div>
          <div className="w-3 h-3 bg-[hsl(var(--primary))] rounded-full animate-bounce delay-75"></div>
          <div className="w-3 h-3 bg-[hsl(var(--primary))] rounded-full animate-bounce delay-150"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold mb-2 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--secondary))] bg-clip-text text-transparent">
          {t("Rezervările tale")}
        </h2>
        <p className="text-[hsl(var(--muted-foreground))]">
          {user?.role === "performer"
            ? t("Administrează rezervările primite")
            : t("Vezi programările tale cu artiști")}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700">
          <p>{error}</p>
        </div>
      )}

      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab("upcoming")}
            className={`px-4 py-2 rounded-md ${
              activeTab === "upcoming"
                ? "bg-[hsl(var(--primary))] text-white"
                : "bg-[hsl(var(--muted))] hover:bg-[hsl(var(--muted-foreground))] hover:bg-opacity-10"
            }`}
          >
            {t("În curs")}
          </button>
          <button
            onClick={() => setActiveTab("past")}
            className={`px-4 py-2 rounded-md ${
              activeTab === "past"
                ? "bg-[hsl(var(--primary))] text-white"
                : "bg-[hsl(var(--muted))] hover:bg-[hsl(var(--muted-foreground))] hover:bg-opacity-10"
            }`}
          >
            {t("Trecute")}
          </button>
        </div>

        <div className="w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[hsl(var(--primary))] focus:border-[hsl(var(--primary))]"
          >
            <option value="all">{t("Toate statusurile")}</option>
            <option value="pending">{t("În așteptare")}</option>
            <option value="confirmed">{t("Confirmate")}</option>
            <option value="rejected">{t("Refuzate")}</option>
            <option value="canceled">{t("Anulate")}</option>

          </select>
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="text-center p-8 bg-[hsl(var(--muted))] rounded-lg">
          <svg
            className="mx-auto h-12 w-12 text-[hsl(var(--muted-foreground))]"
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
          <h3 className="mt-2 text-lg font-medium">{t("Nu există rezervări")}</h3>
          <p className="mt-1 text-[hsl(var(--muted-foreground))]">
            {activeTab === "upcoming" ? t("Nu ai nicio rezervare viitoare.") : t("Nu ai nicio rezervare trecută.")}
          </p>
          <button
            onClick={loadBookings}
            className="mt-4 px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-md hover:bg-opacity-90"
          >
            {t("Reîncarcă rezervările")}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <div key={booking._id} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
              <div className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row justify-between">
                  <div>
                    <div className="flex items-center mb-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeClass(
                          booking.status,
                        )}`}
                      >
                        {statusLabel(booking.status)}
                      </span>
                      <span className="mx-2 text-gray-300">•</span>
                      <span className="text-sm text-gray-500">{t("Nr. {{number}}", { number: booking._id.substring(0, 8) })}</span>
                    </div>

                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      {user?.role === "performer" ? booking.clientName : booking.performer?.name || t("Artist (cont închis)")}
                    </h3>

                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                      <div className="flex items-center">
                        <svg
                          className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <span>{formatDate(booking.date)}</span>
                      </div>

                      <div className="flex items-center">
                        <svg
                          className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <span className="tabular-nums">
                          {booking.timeSlot.start}–{booking.timeSlot.end}
                        </span>
                      </div>

                      <div className="flex items-center">
                        <svg
                          className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span>{booking.eventLocation}</span>
                      </div>

                      <div className="flex items-center">
                        <svg
                          className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          />
                        </svg>
                        <span>{eventTypeLabel(booking.eventType)}</span>
                      </div>
                    </div>

                    <button
                      className="mt-3 text-[hsl(var(--primary))] hover:text-[hsl(var(--primary-dark))] transition-colors"
                      onClick={() => toggleExpand(booking._id)}
                    >
                      {expandedBookingId === booking._id ? t("Ascunde detaliile") : t("Vezi detaliile")}
                    </button>

                    {expandedBookingId === booking._id && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        {booking.eventDetails && (
                          <div className="mb-3">
                            <h4 className="text-sm font-medium text-gray-900">{t("Detalii eveniment")}</h4>
                            <p className="mt-1 text-sm text-gray-600">{booking.eventDetails}</p>
                          </div>
                        )}

                        {booking.message && (
                          <div className="mb-3">
                            <h4 className="text-sm font-medium text-gray-900">{t("Mesaj")}</h4>
                            <p className="mt-1 text-sm text-gray-600">{booking.message}</p>
                          </div>
                        )}

                        {booking.status === "canceled" && booking.cancellationReason && (
                          <div className="mb-3">
                            <h4 className="text-sm font-medium text-gray-900">{t("Motivul anulării")}</h4>
                            <p className="mt-1 text-sm text-gray-600">{booking.cancellationReason}</p>
                          </div>
                        )}

                        {/* Clients see the performer's contact details only once the booking is confirmed */}
                        {user?.role === "performer" && booking.clientAccountDeleted ? (
                          <p className="text-sm text-gray-600">{t("Clientul și-a închis contul.")}</p>
                        ) : user?.role !== "performer" && !booking.performer ? (
                          <p className="text-sm text-gray-600">{t("Artistul și-a închis contul.")}</p>
                        ) : user?.role !== "performer" && !booking.performer?.email ? (
                          <p className="text-sm text-gray-600">
                            {t("Datele de contact ale artistului apar aici după ce confirmă rezervarea.")}
                          </p>
                        ) : (
                        <div>
                          <h4 className="text-sm font-medium text-gray-900">{t("Date de contact")}</h4>
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                            <div className="flex items-center">
                              <svg
                                className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                />
                              </svg>
                              <span>
                                {user?.role === "performer" ? booking.clientEmail : booking.performer.email}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <svg
                                className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                />
                              </svg>
                              <span>{user?.role === "performer" ? booking.clientPhone : booking.performer.phone || "—"}</span>
                            </div>
                          </div>
                        </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 sm:mt-0 flex flex-col sm:items-end">
                    {user?.role === "performer" && booking.status === "pending" && (
                      <div className="flex space-x-3">
                        <button
                          onClick={() => openConfirm({ type: "confirm", id: booking._id })}
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                        >
                          {t("Confirmă")}
                        </button>
                        <button
                          onClick={() => openConfirm({ type: "reject", id: booking._id })}
                          className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[hsl(var(--primary))]"
                        >
                          {t("Refuză")}
                        </button>
                      </div>
                    )}

                    {user?.role === "performer" && booking.status === "confirmed" && (
                      <button
                        onClick={() => openConfirm({ type: "performerCancel", id: booking._id })}
                        className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50"
                      >
                        {t("Anulează")}
                      </button>
                    )}

                    {/* Inside 48 hours of the event clients can't cancel online (same rule as the API) */}
                    {user?.role === "client" &&
                      ["pending", "confirmed"].includes(booking.status) &&
                      hoursUntil(booking) < CLIENT_CANCEL_NOTICE_HOURS && (
                        <p className="max-w-xs text-sm text-gray-600 sm:text-right">
                          {t("Evenimentul e în mai puțin de 48 de ore. Pentru anulare, contactează artistul.")}
                        </p>
                      )}

                    {user?.role === "client" && booking.status === "pending" && hoursUntil(booking) >= CLIENT_CANCEL_NOTICE_HOURS && (
                      <button
                        onClick={() => openConfirm({ type: "cancel", id: booking._id })}
                        className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[hsl(var(--primary))]"
                      >
                        {t("Anulează cererea")}
                      </button>
                    )}

                    {user?.role === "client" && booking.status === "confirmed" && (
                      <div>
                        <div className="flex items-center text-green-600">
                          <svg className="h-5 w-5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="text-sm font-medium">{t("Rezervare confirmată")}</span>
                        </div>
                        {hoursUntil(booking) >= CLIENT_CANCEL_NOTICE_HOURS && (
                        <div className="mt-2">
                          <button
                            onClick={() => openConfirm({ type: "cancel", id: booking._id })}
                            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[hsl(var(--primary))]"
                          >
                            {t("Anulează rezervarea")}
                          </button>
                        </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              {confirmAction.type === "confirm"
                ? t("Confirmi rezervarea?")
                : confirmAction.type === "reject"
                  ? t("Refuzi cererea?")
                  : t("Anulezi rezervarea?")}
            </h3>
            <p className="text-gray-600 mb-6">
              {confirmAction.type === "confirm"
                ? t("Clientul va vedea rezervarea ca fiind confirmată, împreună cu datele tale de contact.")
                : confirmAction.type === "reject"
                  ? t("Clientul va vedea cererea ca fiind refuzată, iar intervalul devine din nou liber.")
                  : confirmAction.type === "performerCancel"
                    ? t("Clientul va vedea rezervarea ca fiind anulată, împreună cu motivul tău.")
                    : t("Anularea nu poate fi revocată.")}
            </p>
            {confirmAction.type === "performerCancel" && (
              <div className="mb-6">
                <label htmlFor="cancel-reason" className="mb-1 block text-sm font-medium">
                  {t("Motivul anulării")}
                </label>
                <textarea
                  id="cancel-reason"
                  rows={3}
                  maxLength={500}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="input h-auto"
                  placeholder={t("De exemplu: un membru al trupei este bolnav")}
                />
              </div>
            )}
            {actionError && (
              <div role="alert" className="mb-6 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
                {actionError}
              </div>
            )}
            <div className="flex justify-end space-x-3">
              <button
                onClick={closeConfirm}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {t("Înapoi")}
              </button>
              <button
                onClick={() => {
                  if (confirmAction.type === "confirm") {
                    handleStatusUpdate(confirmAction.id, "confirmed")
                  } else if (confirmAction.type === "reject") {
                    handleStatusUpdate(confirmAction.id, "rejected")
                  } else if (confirmAction.type === "cancel") {
                    handleCancelBooking(confirmAction.id)
                  } else if (confirmAction.type === "performerCancel") {
                    handleCancelBooking(confirmAction.id, cancelReason.trim())
                  }
                }}
                className={`px-4 py-2 rounded-md text-white ${
                  confirmAction.type === "confirm" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {confirmAction.type === "confirm" ? t("Da, confirmă") : confirmAction.type === "reject" ? t("Da, refuză") : t("Da, anulează")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BookingsList
