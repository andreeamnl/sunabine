import mongoose from "mongoose"
import dotenv from "dotenv"
import { createApp } from "./app.js"
import { checkJwtSecret, MIN_JWT_SECRET_LENGTH } from "./utils/secrets.js"
import { refreshAllRankingsIfStale } from "./utils/ranking.js"

// Load env variables before building the app (it reads CLIENT_URL)
dotenv.config()

// Refuse to start without a key for signing logins (there is no default)
const secretProblem = checkJwtSecret()
if (secretProblem === "missing") {
  console.error("JWT_SECRET is not set. Add it to .env (locally) or the service's environment (Render).")
  process.exit(1)
}
if (secretProblem === "short") {
  console.warn(
    `JWT_SECRET is shorter than ${MIN_JWT_SECRET_LENGTH} characters. Use a long random value, e.g. from: openssl rand -hex 32`,
  )
}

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
    // Artists' places in lists, recalculated on every start (see utils/ranking.js)
    refreshAllRankingsIfStale()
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
