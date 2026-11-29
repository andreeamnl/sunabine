import jwt from "jsonwebtoken"
import User from "../models/User.js"
import { logError } from "../utils/log.js"
import { jwtSecret } from "../utils/secrets.js"

// Reads the login token from the httpOnly cookie or the Authorization header.
// Tokens in the URL are deliberately not accepted: URLs end up in server logs,
// browser history and Referer headers.
export const authenticateToken = (req, res, next) => {
  try {
    let token = req.cookies.token

    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1]
    }

    if (!token) {
      return res.status(401).json({ message: "Authentication required" })
    }

    try {
      const decoded = jwt.verify(token, jwtSecret())
      req.user = decoded
      next()
    } catch (error) {
      return res.status(403).json({ message: "Invalid or expired token" })
    }
  } catch (error) {
    logError("Authentication middleware error", error)
    return res.status(500).json({ message: "Server error during authentication" })
  }
}

// Use after authenticateToken. Loads the logged-in user into req.currentUser
// and rejects the request unless they have the given role.
export const requireRole = (role) => async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(401).json({ message: "Authentication required" })
    }
    if (user.role !== role) {
      return res.status(403).json({ message: `Only ${role}s can do this` })
    }
    req.currentUser = user
    next()
  } catch (error) {
    logError("Role check error", error)
    return res.status(500).json({ message: "Server error" })
  }
}
