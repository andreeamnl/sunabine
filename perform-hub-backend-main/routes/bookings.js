import express from "express"
import Booking from "../models/Booking.js"
import User from "../models/User.js"
import { authenticateToken, requireRole } from "../middleware/auth.js"
import {
  ACTIVE_STATUSES,
  BookingRuleError,
  CLIENT_CANCEL_NOTICE_HOURS,
  PERFORMER_STATUS_TRANSITIONS,
  hoursUntilEvent,
  sendRuleError,
} from "../utils/bookingRules.js"
import { validate } from "../middleware/validate.js"
import {
  bookingStatusBody,
  cancelBookingBody,
  createBookingBody,
  idParams,
  slotAvailabilityQuery,
} from "../validation/schemas.js"
import { logError } from "../utils/log.js"
import { notifyBooking } from "../emails/notifyBooking.js"
import { refreshRanking } from "../utils/ranking.js"

const router = express.Router()

// Create a new booking (requires an account; input checked by createBookingBody)
router.post("/", authenticateToken, validate({ body: createBookingBody }), async (req, res) => {
  try {
    const {
      performerId,
      clientName,
      clientEmail,
      clientPhone,
      date,
      timeSlot,
      eventDetails,
      eventType,
      eventLocation,
      message,
    } = req.body

    if (performerId === req.user.id) {
      return res.status(400).json({ message: "You can't book yourself" })
    }

    // Only performer accounts can be booked
    const performer = await User.findOne({ _id: performerId, role: "performer" })
    if (!performer) {
      return res.status(404).json({ message: "Performer not found" })
    }

    // Check if the date and time slot are available
    const isDateAvailable = performer.availability.some((item) => {
      if (typeof item === "string") {
        return item === date
      }
      return item.date === date
    })

    if (!isDateAvailable) {
      return res.status(400).json({ message: "Selected date is not available" })
    }

    // If there are specific time slots, check if the selected time slot is available
    const availabilityItem = performer.availability.find((item) => typeof item === "object" && item.date === date)

    if (availabilityItem && availabilityItem.timeSlots && availabilityItem.timeSlots.length > 0) {
      const isTimeSlotAvailable = availabilityItem.timeSlots.some(
        (slot) => slot.start === timeSlot.start && slot.end === timeSlot.end,
      )

      if (!isTimeSlotAvailable) {
        return res.status(400).json({ message: "Selected time slot is not available" })
      }
    }

    // Check if there's already a booking for this date and time slot
    const existingBooking = await Booking.findOne({
      performer: performerId,
      date,
      "timeSlot.start": timeSlot.start,
      "timeSlot.end": timeSlot.end,
      status: { $in: ACTIVE_STATUSES },
    })

    if (existingBooking) {
      return res.status(409).json({ code: "SLOT_TAKEN", message: "This time slot is already booked" })
    }

    const booking = new Booking({
      performer: performerId,
      client: req.user.id,
      clientName,
      clientEmail,
      clientPhone,
      date,
      timeSlot,
      eventDetails,
      eventType,
      eventLocation,
      message,
      status: "pending",
    })

    await booking.save()

    res.status(201).json({ message: "Booking request submitted successfully", booking })
    notifyBooking("requested", booking)
  } catch (error) {
    logError("Booking creation error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get all bookings for a performer
router.get("/performer", authenticateToken, requireRole("performer"), async (req, res) => {
  try {
    const bookings = await Booking.find({ performer: req.user.id }).sort({ createdAt: -1 })
    res.json(bookings)
  } catch (error) {
    logError("Get performer bookings error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get all bookings made by a client. The performer's email and phone are only
// included once the booking is confirmed.
router.get("/client", authenticateToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ client: req.user.id })
      .populate("performer", "name email phone genre location profileImage")
      .sort({ createdAt: -1 })

    const result = bookings.map((booking) => {
      const data = booking.toJSON()
      if (data.performer && booking.status !== "confirmed") {
        delete data.performer.email
        delete data.performer.phone
      }
      return data
    })

    res.json(result)
  } catch (error) {
    logError("Get client bookings error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Check if a time slot is available
router.get("/availability", validate({ query: slotAvailabilityQuery }), async (req, res) => {
  try {
    const { performerId, date, startTime, endTime } = req.query

    if (!performerId || !date || !startTime || !endTime) {
      return res.status(400).json({ message: "Missing required parameters" })
    }

    const existingBooking = await Booking.findOne({
      performer: performerId,
      date,
      "timeSlot.start": startTime,
      "timeSlot.end": endTime,
      status: { $in: ACTIVE_STATUSES },
    })

    res.json({ available: !existingBooking })
  } catch (error) {
    logError("Check availability error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Confirm or reject a pending booking (performer only)
router.put("/:id/status", authenticateToken, validate({ params: idParams, body: bookingStatusBody }), async (req, res) => {
  try {
    const { status } = req.body

    if (!["confirmed", "rejected"].includes(status)) {
      return res.status(400).json({
        code: "INVALID_STATUS",
        message: "Status must be 'confirmed' or 'rejected'. Use the cancel route to cancel a booking.",
      })
    }

    const booking = await Booking.findById(req.params.id)
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" })
    }

    if (booking.performer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to update this booking" })
    }

    if (!PERFORMER_STATUS_TRANSITIONS[booking.status]?.includes(status)) {
      return res.status(409).json({
        code: "INVALID_TRANSITION",
        message: `A ${booking.status} booking can't be ${status}`,
      })
    }

    booking.status = status
    booking.answeredAt = new Date()
    await booking.save()
    // Answering (and how fast) counts towards the artist's place in lists
    await refreshRanking(booking.performer)

    res.json({ message: "Booking status updated successfully", booking })
    notifyBooking(status, booking)
  } catch (error) {
    logError("Update booking status error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Cancel a booking.
// - The client who made it can cancel until 48 hours before the event.
// - The performer can cancel a confirmed booking at any time, with a reason.
router.put("/:id/cancel", authenticateToken, validate({ params: idParams, body: cancelBookingBody }), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" })
    }

    const isClient = booking.client?.toString() === req.user.id
    const isPerformer = booking.performer.toString() === req.user.id
    if (!isClient && !isPerformer) {
      return res.status(403).json({ message: "Not authorized to cancel this booking" })
    }

    if (!ACTIVE_STATUSES.includes(booking.status)) {
      throw new BookingRuleError(409, "NOT_CANCELABLE", `This booking is already ${booking.status}`)
    }

    if (isClient) {
      if (hoursUntilEvent(booking) < CLIENT_CANCEL_NOTICE_HOURS) {
        throw new BookingRuleError(
          409,
          "CANCELLATION_WINDOW_CLOSED",
          `Bookings can only be canceled more than ${CLIENT_CANCEL_NOTICE_HOURS} hours before the event. Please contact the performer.`,
        )
      }
      booking.canceledBy = "client"
    } else {
      if (booking.status === "pending") {
        throw new BookingRuleError(409, "REJECT_INSTEAD", "Reject a pending booking instead of canceling it")
      }
      const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : ""
      if (!reason) {
        throw new BookingRuleError(400, "REASON_REQUIRED", "Please give a reason for canceling")
      }
      booking.canceledBy = "performer"
      booking.cancellationReason = reason
    }

    booking.status = "canceled"
    booking.canceledAt = new Date()
    await booking.save()
    await refreshRanking(booking.performer)

    res.json({ message: "Booking canceled successfully", booking })
    notifyBooking(isClient ? "canceledByClient" : "canceledByPerformer", booking)
  } catch (error) {
    if (error instanceof BookingRuleError) return sendRuleError(res, error)
    logError("Cancel booking error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
