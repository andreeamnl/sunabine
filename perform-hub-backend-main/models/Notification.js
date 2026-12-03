import mongoose from "mongoose"

// A note on the website for one person about a booking (the bell in the
// header): a new request for a performer, an answer or a cancellation for
// the other side. Created next to the booking emails (emails/notifyBooking.js).
export const NOTIFICATION_TYPES = ["requested", "confirmed", "rejected", "canceledByClient", "canceledByPerformer"]

// Kept 90 days, then MongoDB deletes them by itself
const KEEP_SECONDS = 90 * 24 * 60 * 60

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

notificationSchema.index({ user: 1, createdAt: -1 })
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_SECONDS })

export default mongoose.model("Notification", notificationSchema)
