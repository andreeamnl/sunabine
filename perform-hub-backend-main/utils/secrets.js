// The key that signs login tokens. There is deliberately no fallback: with a
// guessable default, anyone could forge a login for any account.
export const MIN_JWT_SECRET_LENGTH = 32

export function jwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error("JWT_SECRET is not set")
  return secret
}

// Called once at startup (server.js). Returns problems to report:
// "missing" stops the server, "short" is a warning.
export function checkJwtSecret(secret = process.env.JWT_SECRET) {
  if (!secret) return "missing"
  if (secret.length < MIN_JWT_SECRET_LENGTH) return "short"
  return null
}
