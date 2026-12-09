// Input rules for every API route. Unknown fields are dropped, so clients can
// never set fields like `role` or `password` through routes that don't expect them.
import { z } from "zod"
import { todayInMoldova } from "../utils/bookingRules.js"

// ---------- Building blocks ----------

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID")

const text = (label, max) => z.string().trim().max(max, `${label} must be at most ${max} characters`)
const requiredText = (label, max) => text(label, max).min(1, `${label} is required`)

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .email("Please enter a valid email address")

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")

// Digits with optional +, spaces, dashes, dots or brackets, e.g. "+373 69 123 456"
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s\-().]{6,20}$/, "Please enter a valid phone number")
const optionalPhone = z.union([phone, z.literal("")]).optional()

const httpsUrl = z
  .string()
  .trim()
  .max(2048, "Link is too long")
  .url("Please enter a valid link")
  .refine((url) => url.startsWith("https://"), "Links must start with https://")
// Images can be cleared with null or an empty string
const optionalImage = z.union([httpsUrl, z.literal(""), z.null()]).optional()

const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must look like YYYY-MM-DD")
  .refine(isRealDate, "That date doesn't exist")
const upcomingDate = date.refine((value) => value >= todayInMoldova(), "Dates can't be in the past")

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Times must look like HH:MM")
const timeSlot = z
  .object({ start: time, end: time })
  .refine((slot) => slot.end > slot.start, { message: "A time slot must end after it starts", path: ["end"] })

// ---------- Route schemas ----------

export const idParams = z.object({ id: objectId })

export const registerBody = z.object({
  name: requiredText("Name", 100),
  email,
  password,
  role: z.enum(["client", "performer"], { message: "Role must be client or performer" }).default("client"),
  genre: text("Genre", 50).optional(),
  location: text("Location", 100).optional(),
  bio: text("Bio", 500).optional(),
  phone: optionalPhone,
})

export const loginBody = z.object({
  email: z.string({ message: "Email is required" }).trim().toLowerCase().max(254),
  password: z.string({ message: "Password is required" }).max(128),
})

export const forgotPasswordBody = z.object({ email })

// Deleting an account needs the current password again
export const deleteAccountBody = z.object({
  password: z.string({ message: "Password is required" }).min(1, "Password is required").max(128),
})

// token: the 64 hex characters from the emailed link
export const resetPasswordBody = z.object({
  token: z.string().regex(/^[a-f\d]{64}$/, "This reset link is invalid or has expired"),
  password,
})

export const profileBody = z.object({
  bio: text("Bio", 500).optional(),
  genre: text("Genre", 50).optional(),
  location: text("Location", 100).optional(),
  phone: optionalPhone,
  profileImage: optionalImage,
  bannerImage: optionalImage,
  media: z
    .array(
      z.object({
        type: z.enum(["image", "video"], { message: "Media type must be image or video" }),
        url: httpsUrl,
        public_id: z.string().max(300).optional(),
      }),
    )
    .max(50, "You can add at most 50 photos and videos")
    .optional(),
})

export const availabilityBody = z.object({
  dates: z
    .array(
      z.object({
        date: upcomingDate,
        timeSlots: z.array(timeSlot).max(24, "At most 24 time slots per day").default([]),
      }),
      { message: "Availability must be a list of dates" },
    )
    .max(366, "You can set at most 366 dates at once")
    .refine((dates) => new Set(dates.map((d) => d.date)).size === dates.length, "Each date can only appear once"),
})

export const createBookingBody = z.object({
  performerId: objectId,
  clientName: requiredText("Name", 100),
  clientEmail: email,
  clientPhone: phone,
  date: upcomingDate,
  timeSlot,
  eventType: requiredText("Event type", 100),
  eventLocation: requiredText("Event location", 200),
  eventDetails: text("Event details", 2000).default(""),
  message: text("Message", 2000).optional(),
})

export const bookingStatusBody = z.object({
  status: z.string({ message: "Status is required" }),
})

export const cancelBookingBody = z.object({
  reason: text("Reason", 500).optional(),
})

// GET /api/performers/search: the website's artists page. Any real date is
// accepted (an old bookmarked search simply finds no one free).
const queryText = (label, max) => z.string().trim().max(max, `${label} must be at most ${max} characters`).default("")
export const performerSearchQuery = z.object({
  q: queryText("Search", 100),
  gen: queryText("Genre", 50),
  oras: queryText("City", 100),
  data: z.union([date, z.literal("")]).default(""),
  sort: z.enum(["recommended", "newest"]).default("recommended"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
})

export const slotAvailabilityQuery = z.object({
  performerId: objectId,
  date,
  startTime: time,
  endTime: time,
})
