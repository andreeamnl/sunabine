// Fills a DEVELOPMENT database with sample performers, clients and bookings.
//
//   npm run seed
//
// Safety: this script deletes all users and bookings in the target database
// before inserting sample data, so it refuses to run unless the database name
// ends in "_dev" or "_test" and NODE_ENV is not "production".

import crypto from "node:crypto"
import mongoose from "mongoose"
import dotenv from "dotenv"
import User from "../models/User.js"
import Booking from "../models/Booking.js"

dotenv.config()

// Every sample account uses the same password, taken from SEED_PASSWORD in
// .env so it isn't written in the (public) code. Without it, a random one is
// made for this run and shown at the end; set SEED_PASSWORD to keep the same
// password every time you reseed.
const PASSWORD_GENERATED = !process.env.SEED_PASSWORD
const SAMPLE_PASSWORD = process.env.SEED_PASSWORD || crypto.randomBytes(9).toString("base64url")
const SAFE_DB_NAME = /_(dev|test)$/

const daysFromToday = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10) // YYYY-MM-DD, the format the app stores
}

const slots = (...ranges) => ranges.map(([start, end]) => ({ start, end }))

const performers = [
  {
    name: "Trio Aurora",
    email: "aurora@example.test",
    genre: "Jazz",
    location: "Chișinău",
    bio: "Trio de jazz pentru nunți, cine festive și evenimente corporative.",
    phone: "+37360000001",
    groupSize: 3,
    availability: [
      { date: daysFromToday(7), timeSlots: slots(["18:00", "20:00"], ["20:00", "22:00"]) },
      { date: daysFromToday(14), timeSlots: slots(["19:00", "22:00"]) },
      { date: daysFromToday(21), timeSlots: slots(["17:00", "19:00"], ["19:30", "21:30"]) },
    ],
  },
  {
    name: "Nord Rock Band",
    email: "nordrock@example.test",
    genre: "Rock",
    location: "Bălți",
    bio: "Rock clasic și cover-uri, cu propriul echipament de sunet.",
    phone: "+37360000002",
    groupSize: 5,
    availability: [
      { date: daysFromToday(10), timeSlots: slots(["20:00", "23:00"]) },
      { date: daysFromToday(17), timeSlots: slots(["20:00", "23:00"]) },
    ],
  },
  {
    name: "Elena Pop",
    email: "elena@example.test",
    genre: "Pop",
    location: "Chișinău",
    bio: "Solistă pop, repertoriu în română, rusă și engleză.",
    phone: "+37360000003",
    groupSize: 1,
    availability: [
      { date: daysFromToday(5), timeSlots: slots(["18:00", "19:00"], ["21:00", "22:00"]) },
      { date: daysFromToday(12), timeSlots: slots(["18:00", "20:00"]) },
    ],
  },
  {
    name: "Cvartetul Clasic",
    email: "clasic@example.test",
    genre: "Classical",
    location: "Cahul",
    bio: "Cvartet de coarde pentru ceremonii și recepții.",
    phone: "+37360000004",
    groupSize: 4,
    availability: [{ date: daysFromToday(9), timeSlots: slots(["12:00", "14:00"], ["16:00", "18:00"]) }],
  },
  {
    name: "Folk de Acasă",
    email: "folk@example.test",
    genre: "Folk",
    location: "Orhei",
    bio: "Muzică populară moldovenească, formație completă.",
    phone: "+37360000005",
    groupSize: 6,
    availability: [], // a performer who hasn't set availability yet
  },
  {
    name: "DJ Nova",
    email: "djnova@example.test",
    genre: "Electronic",
    location: "Chișinău",
    bio: "DJ pentru petreceri private și evenimente de firmă.",
    phone: "+37360000006",
    groupSize: 1,
    availability: [{ date: daysFromToday(3), timeSlots: slots(["20:00", "23:30"]) }],
  },
]

const clients = [
  { name: "Ana Client", email: "ana@example.test", location: "Chișinău", phone: "+37369000001" },
  { name: "Ion Client", email: "ion@example.test", location: "Bălți", phone: "+37369000002" },
]

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error("MONGODB_URI is not set (see .env.example)")
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed with NODE_ENV=production")

  await mongoose.connect(uri)
  const dbName = mongoose.connection.db.databaseName
  if (!SAFE_DB_NAME.test(dbName)) {
    throw new Error(
      `Refusing to seed database "${dbName}". The seed script wipes data, so the database name must end in "_dev" or "_test".`,
    )
  }

  if (SAMPLE_PASSWORD.length < 8) throw new Error("SEED_PASSWORD must be at least 8 characters, like any password on the site")
  console.log(`Seeding database "${dbName}"...`)
  await Promise.all([User.deleteMany({}), Booking.deleteMany({})])

  // Model.create runs the save hook, so passwords get hashed.
  const createdPerformers = await User.create(
    performers.map((p) => ({ ...p, role: "performer", password: SAMPLE_PASSWORD })),
  )
  const createdClients = await User.create(clients.map((c) => ({ ...c, role: "client", password: SAMPLE_PASSWORD })))

  const [aurora, nordRock, elena] = createdPerformers
  const [ana, ion] = createdClients
  const bookingFor = (performer, client, date, timeSlot, status, extra = {}) => ({
    performer: performer._id,
    client: client._id,
    clientName: client.name,
    clientEmail: client.email,
    clientPhone: client.phone,
    date,
    timeSlot,
    eventDetails: "Eveniment de test",
    eventType: "Wedding", // stored in English, like the booking form does
    eventLocation: client.location,
    status,
    ...extra,
  })

  await Booking.create([
    bookingFor(aurora, ana, performers[0].availability[0].date, { start: "18:00", end: "20:00" }, "pending", {
      message: "Ne-ar plăcea un set de jazz la cină.",
    }),
    bookingFor(aurora, ion, performers[0].availability[1].date, { start: "19:00", end: "22:00" }, "confirmed"),
    bookingFor(nordRock, ana, performers[1].availability[0].date, { start: "20:00", end: "23:00" }, "rejected"),
    bookingFor(elena, ion, performers[2].availability[0].date, { start: "21:00", end: "22:00" }, "canceled"),
  ])

  console.log(`Created ${createdPerformers.length} performers, ${createdClients.length} clients and 4 bookings.`)
  if (PASSWORD_GENERATED) {
    console.log(`All sample accounts use this password, made up for this run: ${SAMPLE_PASSWORD}`)
    console.log("(Set SEED_PASSWORD in .env to choose one that stays the same.)")
  } else {
    console.log("All sample accounts use the password in SEED_PASSWORD (.env).")
  }
}

main()
  .catch((err) => {
    console.error(`Seed failed: ${err.message}`)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
