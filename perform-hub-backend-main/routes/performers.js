import express from "express"
import User from "../models/User.js"
import { authenticateToken, requireRole } from "../middleware/auth.js"
import { validate } from "../middleware/validate.js"
import { availabilityBody, idParams, profileBody } from "../validation/schemas.js"
import { logError } from "../utils/log.js"

const router = express.Router()

// Fields never shown on public performer pages. Contact details are only
// shared with a client once their booking is confirmed (see bookings routes).
const PRIVATE_FIELDS = "-password -email -phone"

// Get all performers
router.get("/", async (req, res) => {
  try {
    const performers = await User.find({ role: "performer" }).select(PRIVATE_FIELDS)
    res.json(performers)
  } catch (error) {
    logError("Error fetching performers", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get performer by ID
router.get("/:id", validate({ params: idParams }), async (req, res) => {
  try {
    const performer = await User.findOne({ _id: req.params.id, role: "performer" }).select(PRIVATE_FIELDS)
    if (!performer) {
      return res.status(404).json({ message: "Performer not found" })
    }

    res.json(performer)
  } catch (error) {
    logError("Get performer error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Update performer availability (upcoming dates only, each with valid time slots)
router.post(
  "/availability",
  authenticateToken,
  requireRole("performer"),
  validate({ body: availabilityBody }),
  async (req, res) => {
    try {
      const { dates } = req.body
      const user = req.currentUser

      user.availability = dates
      await user.save()

      res.json({ message: "Availability updated successfully", user })
    } catch (error) {
      logError("Update availability error", error)
      res.status(500).json({ message: "Server error" })
    }
  },
)

// Update performer profile (https image links only, bio up to 500 characters, ...)
router.put("/profile", authenticateToken, validate({ body: profileBody }), async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    // Update text fields from req.body
    const { bio, genre, location, phone, profileImage, bannerImage, media } = req.body

    // Update fields if provided
    if (bio !== undefined) user.bio = bio
    if (genre !== undefined) user.genre = genre
    if (location !== undefined) user.location = location
    if (phone !== undefined) user.phone = phone
    if (profileImage !== undefined) user.profileImage = profileImage
    if (bannerImage !== undefined) user.bannerImage = bannerImage

    // Handle media array
    if (media && Array.isArray(media)) {
      user.media = media
    }

    await user.save()

    res.json({ message: "Profile updated successfully", user })
  } catch (error) {
    logError("Update profile error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
