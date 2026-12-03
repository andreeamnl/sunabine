import express from "express"
import Notification from "../models/Notification.js"
import { authenticateToken } from "../middleware/auth.js"
import { logError } from "../utils/log.js"

// The notifications behind the bell in the website's header. Everyone only
// ever sees their own.
const router = express.Router()
const LIST_LIMIT = 30

// The latest notifications, newest first, with what the website needs to
// describe each one ("Cerere nouă de la Ana pentru 20 decembrie")
router.get("/", authenticateToken, async (req, res) => {
  try {
    const [notifications, unread] = await Promise.all([
      Notification.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .limit(LIST_LIMIT)
        .populate({
          path: "booking",
          select: "date timeSlot eventType clientName clientAccountDeleted performer",
          populate: { path: "performer", select: "name" },
        }),
      Notification.countDocuments({ user: req.user.id, readAt: null }),
    ])

    const items = notifications.map((n) => ({
      id: n._id,
      type: n.type,
      createdAt: n.createdAt,
      read: Boolean(n.readAt),
      booking: n.booking && {
        id: n.booking._id,
        date: n.booking.date,
        timeSlot: n.booking.timeSlot,
        eventType: n.booking.eventType,
        clientName: n.booking.clientName,
        // null when the performer has deleted their account
        performerName: n.booking.performer?.name ?? null,
      },
    }))
    res.json({ unread, items })
  } catch (error) {
    logError("Get notifications error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Just the number on the badge; the website asks for it every minute
router.get("/unread-count", authenticateToken, async (req, res) => {
  try {
    res.json({ unread: await Notification.countDocuments({ user: req.user.id, readAt: null }) })
  } catch (error) {
    logError("Count notifications error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Marks every notification as read (opening the bell does this)
router.post("/read", authenticateToken, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id, readAt: null }, { $set: { readAt: new Date() } })
    res.json({ unread: 0 })
  } catch (error) {
    logError("Mark notifications read error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
