import express from "express"
import User from "../models/User.js"
import { authenticateToken } from "../middleware/auth.js"
import { computeStats, isAdminEmail } from "../utils/stats.js"
import { logError } from "../utils/log.js"

// The private "Cifrele SunăBine" page. Only accounts whose email is listed in
// ADMIN_EMAILS can read it.
const router = express.Router()

router.get("/", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("email")
    if (!user || !isAdminEmail(user.email)) {
      return res.status(403).json({ code: "ADMIN_ONLY", message: "Only SunăBine's team can see this" })
    }
    res.json(await computeStats())
  } catch (error) {
    logError("Stats error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
