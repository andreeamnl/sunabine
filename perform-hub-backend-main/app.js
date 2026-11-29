import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import path from "path"
import { fileURLToPath } from "url"

// Routes
import authRoutes from "./routes/auth.js"
import performerRoutes from "./routes/performers.js"
import bookingRoutes from "./routes/bookings.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Builds the Express app without connecting to a database or listening on a
// port, so tests can use it directly. server.js does both for the real server.
// Call it after environment variables are loaded: it reads CLIENT_URL.
export function createApp() {
  const app = express()
  const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173"

  // Middleware
  app.use(express.json({ limit: "100kb" }))
  app.use(cookieParser())
  app.use(
    cors({
      origin: CLIENT_URL,
      credentials: true,
    }),
  )

  // Static files
  app.use("/uploads", express.static(path.join(__dirname, "uploads")))

  // Routes
  app.use("/api/auth", authRoutes)
  app.use("/api/performers", performerRoutes)
  app.use("/api/bookings", bookingRoutes)

  // Root route for health check
  app.get("/", (req, res) => {
    res.send("API is running")
  })

  // Error handling middleware. Bad requests get a clear 4xx; anything else is
  // logged and answered with a generic 500 (never a stack trace).
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ code: "INVALID_JSON", message: "The request body isn't valid JSON" })
    }
    if (err.type === "entity.too.large") {
      return res.status(413).json({ code: "PAYLOAD_TOO_LARGE", message: "The request is too large" })
    }
    console.error(err.stack)
    res.status(500).json({ message: "Something went wrong!" })
  })

  return app
}
