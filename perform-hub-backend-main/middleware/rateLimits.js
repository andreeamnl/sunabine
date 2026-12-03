// Limits on repeated requests, against password guessing and spam.
// Every limiter answers with 429 and the code TOO_MANY_REQUESTS (the frontend
// shows a Romanian message), plus standard RateLimit/Retry-After headers.
import { rateLimit, ipKeyGenerator, MINUTE, HOUR } from "express-rate-limit"

// The live API sits behind Cloudflare, which puts the visitor's real IP in
// CF-Connecting-IP (and overwrites any value the visitor sends). Without
// Cloudflare (locally, in tests) we fall back to the connection's address.
// ipKeyGenerator groups IPv6 addresses by network, so rotating through one's
// own IPv6 range doesn't escape the limit.
const clientIp = (req) => ipKeyGenerator(req.headers["cf-connecting-ip"] || req.ip || "unknown")

// Counts per email address (lowercased), or per IP when there's no email
const emailKey = (req) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : ""
  return email ? `email:${email}` : `ip:${clientIp(req)}`
}

const limiter = (options) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    // We pick the IP ourselves (see clientIp), so X-Forwarded-For is irrelevant
    validate: { xForwardedForHeader: false },
    handler: (req, res, next, opts) =>
      res.status(opts.statusCode).json({
        code: "TOO_MANY_REQUESTS",
        message: "Too many attempts. Please wait a moment and try again.",
      }),
    ...options,
  })

// Fresh limiters, with their own counters, for each app instance
export function createRateLimiters() {
  return {
    // Wrong passwords, counted per email address so each account is protected
    // however many IPs an attacker uses. Successful logins don't count.
    loginPerAccount: limiter({
      windowMs: 15 * MINUTE,
      limit: 10,
      skipSuccessfulRequests: true,
      keyGenerator: emailKey,
    }),

    // Wrong passwords from one IP across many accounts (credential stuffing)
    loginPerIp: limiter({
      windowMs: 15 * MINUTE,
      limit: 50,
      skipSuccessfulRequests: true,
      keyGenerator: clientIp,
    }),

    // "Forgot password" emails: 3 an hour per address, so nobody can flood
    // someone's inbox, and 10 an hour per IP
    resetEmailPerAccount: limiter({
      windowMs: HOUR,
      limit: 3,
      keyGenerator: emailKey,
    }),
    resetEmailPerIp: limiter({
      windowMs: HOUR,
      limit: 10,
      keyGenerator: clientIp,
    }),

    // Choosing a new password with a reset link
    resetPassword: limiter({
      windowMs: HOUR,
      limit: 20,
      keyGenerator: clientIp,
    }),

    // Deleting an account (it checks the password), per logged-in user
    deleteAccount: limiter({
      windowMs: HOUR,
      limit: 10,
      keyGenerator: (req) => (req.user?.id ? `user:${req.user.id}` : `ip:${clientIp(req)}`),
    }),

    // New accounts from one IP
    register: limiter({
      windowMs: HOUR,
      limit: 10,
      keyGenerator: clientIp,
    }),

    // Booking requests per logged-in user (used after the login check)
    booking: limiter({
      windowMs: HOUR,
      limit: 20,
      keyGenerator: (req) => (req.user?.id ? `user:${req.user.id}` : `ip:${clientIp(req)}`),
    }),

    // A generous overall ceiling per IP for the whole API
    api: limiter({
      windowMs: MINUTE,
      limit: 300,
      keyGenerator: clientIp,
    }),
  }
}
