import express from "express"
import jwt from "jsonwebtoken"
import User from "../models/User.js"
import { authenticateToken } from "../middleware/auth.js"
import { validate } from "../middleware/validate.js"
import { loginBody, registerBody } from "../validation/schemas.js"
import { logError } from "../utils/log.js"
import { jwtSecret } from "../utils/secrets.js"

const router = express.Router()

// Register a new user (input checked by registerBody: valid email, 8+ character password, ...)
router.post("/register", validate({ body: registerBody }), async (req, res) => {
  try {
    const { name, email, password, genre, location, bio, phone, role } = req.body

    // Check if user already exists (emails are stored lowercase)
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ code: "EMAIL_TAKEN", message: "User already exists with this email" })
    }

    const user = new User({ name, email, password, genre, location, bio, phone, role })
    await user.save()

    res.status(201).json({ message: "User registered successfully" })
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the database's
    // unique index catches the second one
    if (error.code === 11000) {
      return res.status(400).json({ code: "EMAIL_TAKEN", message: "User already exists with this email" })
    }
    logError("Registration error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Login user. The email is lowercased first, so "Ana@Example.com" also works.
router.post("/login", validate({ body: loginBody }), async (req, res) => {
  try {
    const { email, password } = req.body

    // Find user
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" })
    }

    // Check password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" })
    }

    // Generate JWT
    const token = jwt.sign({ id: user._id }, jwtSecret(), { expiresIn: "7d" })

    // Set cookie
    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })

    res.json({ user, token })
  } catch (error) {
    logError("Login error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Logout user
router.post("/logout", (req, res) => {
  res.clearCookie("token")
  res.json({ message: "Logged out successfully" })
})

// Get current user
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({ user })
  } catch (error) {
    logError("Get user error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
