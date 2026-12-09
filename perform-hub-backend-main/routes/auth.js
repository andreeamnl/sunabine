import crypto from "node:crypto"
import express from "express"
import jwt from "jsonwebtoken"
import User from "../models/User.js"
import { authenticateToken } from "../middleware/auth.js"
import { validate } from "../middleware/validate.js"
import {
  deleteAccountBody,
  forgotPasswordBody,
  loginBody,
  registerBody,
  resetPasswordBody,
} from "../validation/schemas.js"
import { logError } from "../utils/log.js"
import { jwtSecret } from "../utils/secrets.js"
import { runInBackground, sendEmail } from "../utils/email.js"
import { siteUrl } from "../emails/layout.js"
import { accountDeletedEmail, passwordChangedEmail, passwordResetEmail } from "../emails/accountEmails.js"
import { deleteAccount } from "../utils/deleteAccount.js"
import { BookingRuleError, sendRuleError } from "../utils/bookingRules.js"
import { isAdminEmail } from "../utils/stats.js"
import { refreshRanking } from "../utils/ranking.js"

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
    // New artists get their score (and new-artist boost) right away
    if (role === "performer") await refreshRanking(user._id)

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

    res.json({ user: { ...user.toJSON(), isAdmin: isAdminEmail(user.email) }, token })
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

// ---------- Forgotten password ----------

export const RESET_LINK_MINUTES = 60
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex")

// Emails a link to choose a new password. The answer is the same whether or
// not the email has an account, and it's sent before looking the account up,
// so neither the text nor the timing tells anyone who is registered.
router.post("/forgot-password", validate({ body: forgotPasswordBody }), (req, res) => {
  const { email } = req.body
  res.json({ message: "If an account exists for this email, we've sent a link to reset the password" })

  runInBackground("Password reset email", async () => {
    const user = await User.findOne({ email }).select("name email")
    if (!user) return

    // 32 random bytes: impossible to guess. Only its hash is stored; a new
    // link replaces any earlier one.
    const token = crypto.randomBytes(32).toString("hex")
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          passwordResetTokenHash: hashToken(token),
          passwordResetExpires: new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000),
        },
      },
    )
    // The token goes after "#": browsers never send that part to a server,
    // so it can't end up in the website host's logs
    await sendEmail({
      to: user.email,
      ...passwordResetEmail({
        name: user.name,
        url: siteUrl(`/reset-password#token=${token}`),
        minutes: RESET_LINK_MINUTES,
      }),
    })
  })
})

// Sets a new password with the token from the emailed link. The link works
// once: the token is removed in the same step that checks it. Every earlier
// login stops working, and the owner gets an email about the change.
router.post("/reset-password", validate({ body: resetPasswordBody }), async (req, res) => {
  try {
    const { token, password } = req.body

    const user = await User.findOneAndUpdate(
      { passwordResetTokenHash: hashToken(token), passwordResetExpires: { $gt: new Date() } },
      { $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 } },
    )
    if (!user) {
      return res.status(400).json({ code: "RESET_LINK_INVALID", message: "This reset link is invalid or has expired" })
    }

    user.password = password // hashed by the model before saving
    // A second earlier, so a login right after this (same second) still works
    user.passwordChangedAt = new Date(Date.now() - 1000)
    await user.save({ validateModifiedOnly: true })

    res.json({ message: "Your password has been changed" })

    sendEmail({
      to: user.email,
      ...passwordChangedEmail({ name: user.name, loginUrl: siteUrl("/login"), resetUrl: siteUrl("/forgot-password") }),
    })
  } catch (error) {
    logError("Password reset error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Deletes the logged-in account (see utils/deleteAccount.js for exactly what
// happens). The current password is asked again, so a borrowed phone or a
// stolen login can't delete the account.
router.delete("/me", authenticateToken, validate({ body: deleteAccountBody }), async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) return res.status(401).json({ message: "Authentication required" })
    if (!(await user.comparePassword(req.body.password))) {
      return res.status(400).json({ code: "PASSWORD_INCORRECT", message: "Incorrect password" })
    }

    const { withdrawn } = await deleteAccount(user)
    res.clearCookie("token")
    res.json({ message: "Your account has been deleted", withdrawn })

    sendEmail({ to: user.email, ...accountDeletedEmail({ name: user.name, homeUrl: siteUrl("/") }) })
  } catch (error) {
    if (error instanceof BookingRuleError) return sendRuleError(res, error)
    logError("Delete account error", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get current user
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({ user: { ...user.toJSON(), isAdmin: isAdminEmail(user.email) } })
  } catch (error) {
    logError("Get user error", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router
