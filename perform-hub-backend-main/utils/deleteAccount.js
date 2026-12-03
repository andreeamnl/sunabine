// Deleting an account, as promised in the privacy policy ("Drepturile tale").
//
// 1. Refused while the account has confirmed bookings still to come: the
//    other side is counting on them. They have to be canceled first, or
//    the account deleted after they've happened.
// 2. Requests still waiting for an answer are withdrawn: a client's become
//    canceled, a performer's become declined. For upcoming dates the other
//    side is emailed, as for any cancellation or answer.
// 3. In the bookings the person made as a client, their name, contact
//    details, place and messages are replaced or removed. The performers
//    keep the date and type of event in their history, marked as coming
//    from a deleted account.
// 4. The account itself is deleted: profile, photo and video list,
//    availability. That also ends every login.
//
// Photos and videos stay stored at Cloudinary (deleting them there needs
// Cloudinary's secret key on the server); nothing links to them anymore.
import Booking from "../models/Booking.js"
import User from "../models/User.js"
import Notification from "../models/Notification.js"
import { BookingRuleError, todayInMoldova } from "./bookingRules.js"
import { notifyBooking } from "../emails/notifyBooking.js"

// What replaces a deleted client's details in their bookings. The email is
// on the reserved ".invalid" domain, which can never receive anything.
export const DELETED_CLIENT = {
  clientName: "Cont șters",
  clientEmail: "cont-sters@sters.invalid",
  clientPhone: "—",
  eventLocation: "—",
}

export async function deleteAccount(user) {
  const today = todayInMoldova()
  const involving = { $or: [{ client: user._id }, { performer: user._id }] }

  const upcomingConfirmed = await Booking.countDocuments({ ...involving, status: "confirmed", date: { $gte: today } })
  if (upcomingConfirmed > 0) {
    throw new BookingRuleError(
      409,
      "ACTIVE_BOOKINGS",
      "Cancel your upcoming confirmed bookings first, or delete the account after they've happened",
    )
  }

  const pending = await Booking.find({ ...involving, status: "pending" })
  for (const booking of pending) {
    const asClient = booking.client?.equals(user._id)
    if (asClient) {
      booking.status = "canceled"
      booking.canceledBy = "client"
      booking.canceledAt = new Date()
    } else {
      booking.status = "rejected"
    }
    await booking.save({ validateModifiedOnly: true })
    if (booking.date >= today) {
      if (asClient) notifyBooking("canceledByClient", booking)
      else notifyBooking("rejected", booking, { performer: user })
    }
  }

  await Booking.updateMany(
    { client: user._id },
    {
      $set: { ...DELETED_CLIENT, clientAccountDeleted: true },
      $unset: { client: 1, message: 1, eventDetails: 1 },
    },
  )
  await Notification.deleteMany({ user: user._id })
  await User.deleteOne({ _id: user._id })
  return { withdrawn: pending.length }
}
