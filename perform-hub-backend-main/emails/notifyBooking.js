// Who is emailed when something happens to a booking. Emails go to the
// accounts involved. "Reply" reaches the other side only where their contact
// details are already visible: the client's for the performer, the
// performer's for the client once the booking is confirmed.
import User from "../models/User.js"
import Notification from "../models/Notification.js"
import { runInBackground, sendEmail } from "../utils/email.js"
import {
  canceledByClientToPerformer,
  canceledByPerformerToClient,
  confirmedToClient,
  rejectedToClient,
  requestReceivedToClient,
  requestToPerformer,
} from "./bookingEmails.js"

// Who a booking event is about: a new request or a client's cancellation
// concerns the performer; an answer or a performer's cancellation, the client
const recipientOf = (event, booking) =>
  event === "requested" || event === "canceledByClient" ? booking.performer : booking.client

// event: "requested" | "confirmed" | "rejected" | "canceledByClient" | "canceledByPerformer"
// known.performer: the performer's details, when their account is being
// deleted and can no longer be looked up
export function notifyBooking(event, booking, known = {}) {
  return runInBackground(`Booking email (${event})`, async () => {
    // The note on the website (the bell); old guest bookings have no client account
    const recipient = recipientOf(event, booking)
    if (recipient) await Notification.create({ user: recipient, type: event, booking: booking._id })

    const [performer, clientAccount] = await Promise.all([
      known.performer ?? User.findById(booking.performer).select("name email phone"),
      booking.client ? User.findById(booking.client).select("email") : null,
    ])
    if (!performer) return
    const clientEmail = clientAccount?.email || booking.clientEmail
    const data = { booking, performer }

    switch (event) {
      case "requested":
        await Promise.all([
          sendEmail({ to: performer.email, replyTo: booking.clientEmail, ...requestToPerformer(data) }),
          sendEmail({ to: clientEmail, ...requestReceivedToClient(data) }),
        ])
        break
      case "confirmed":
        await sendEmail({ to: clientEmail, replyTo: performer.email, ...confirmedToClient(data) })
        break
      case "rejected":
        await sendEmail({ to: clientEmail, ...rejectedToClient(data) })
        break
      case "canceledByClient":
        await sendEmail({ to: performer.email, replyTo: booking.clientEmail, ...canceledByClientToPerformer(data) })
        break
      case "canceledByPerformer":
        await sendEmail({ to: clientEmail, replyTo: performer.email, ...canceledByPerformerToClient(data) })
        break
      default:
        throw new Error(`Unknown booking event: ${event}`)
    }
  })
}
