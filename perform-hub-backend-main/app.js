import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import helmet from "helmet"
import path from "path"
import { fileURLToPath } from "url"
import { authenticateToken } from "./middleware/auth.js"
import { createRateLimiters } from "./middleware/rateLimits.js"
import { logError } from "./utils/log.js"

// Routes
import authRoutes from "./routes/auth.js"
import performerRoutes from "./routes/performers.js"
import bookingRoutes from "./routes/bookings.js"
import notificationRoutes from "./routes/notifications.js"
import statsRoutes from "./routes/stats.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Builds the Express app without connecting to a database or listening on a
// port, so tests can use it directly. server.js does both for the real server.
// Call it after environment variables are loaded: it reads CLIENT_URL.
//
// rateLimit: false turns the limits on repeated requests off. Only the test
// suite does that, so ordinary tests can create many accounts quickly; the
// limits themselves are tested with rateLimit on.
export function createApp({ rateLimit = true } = {}) {
  const app = express()
  const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173"

  // Standard security headers (nosniff, frame protection, …) and no
  // "X-Powered-By: Express" advertising the server technology
  app.use(helmet())

  // Middleware
  app.use(express.json({ limit: "100kb" }))
  app.use(cookieParser())
  app.use(
    cors({
      origin: CLIENT_URL,
      credentials: true,
    }),
  )

  // Limits on repeated requests (see middleware/rateLimits.js). They run before
  // the routes, after the body is read (the login limit counts per email).
  if (rateLimit) {
    const limits = createRateLimiters()
    app.use("/api", limits.api)
    app.post("/api/auth/login", limits.loginPerIp, limits.loginPerAccount)
    app.post("/api/auth/register", limits.register)
    app.post("/api/auth/forgot-password", limits.resetEmailPerIp, limits.resetEmailPerAccount)
    app.post("/api/auth/reset-password", limits.resetPassword)
    app.delete("/api/auth/me", authenticateToken, limits.deleteAccount)
    app.post("/api/bookings", authenticateToken, limits.booking)
  }

  // Static files
  app.use("/uploads", express.static(path.join(__dirname, "uploads")))

  // Routes
  app.use("/api/auth", authRoutes)
  app.use("/api/performers", performerRoutes)
  app.use("/api/bookings", bookingRoutes)
  app.use("/api/notifications", notificationRoutes)
  app.use("/api/stats", statsRoutes)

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
    logError("Unhandled error", err)
    res.status(500).json({ message: "Something went wrong!" })
  })

  return app
}
