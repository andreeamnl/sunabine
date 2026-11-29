import mongoose from "mongoose"
import dotenv from "dotenv"
import { createApp } from "./app.js"

// Load env variables before building the app (it reads CLIENT_URL)
dotenv.config()

const app = createApp()
const PORT = process.env.PORT || 5000

// Connect to MongoDB, retrying if the first attempt fails (e.g. a DNS hiccup
// while a sleeping Render instance wakes up). Mongoose doesn't retry the
// initial connection on its own, so without this every query would hang.
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/performer-booking"
const RETRY_DELAY_MS = 5000

const connectToMongo = async (attempt = 1) => {
  try {
    await mongoose.connect(MONGODB_URI)
    console.log("Connected to MongoDB")
  } catch (err) {
    console.error(`MongoDB connection error (attempt ${attempt}):`, err.message)
    console.log(`Retrying MongoDB connection in ${RETRY_DELAY_MS / 1000}s...`)
    setTimeout(() => connectToMongo(attempt + 1), RETRY_DELAY_MS)
  }
}

connectToMongo()

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
