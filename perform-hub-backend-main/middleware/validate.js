// Checks a request against zod schemas before the route runs, e.g.
//   router.post("/", validate({ body: createBookingBody }), handler)
// Invalid input gets a 400 like:
//   { code: "VALIDATION_ERROR", message: "Please enter a valid email address",
//     errors: [{ field: "clientEmail", message: "Please enter a valid email address" }] }
// The cleaned-up body (trimmed, lowercased email, unknown fields removed)
// replaces req.body; a cleaned-up query (with defaults filled in) is in
// req.validQuery.
export const validate = (schemas) => (req, res, next) => {
  for (const part of ["params", "query", "body"]) {
    const schema = schemas[part]
    if (!schema) continue

    const result = schema.safeParse(req[part] ?? {})
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
      return res.status(400).json({ code: "VALIDATION_ERROR", message: errors[0].message, errors })
    }

    if (part === "body") req.body = result.data
    if (part === "query") req.validQuery = result.data
  }
  next()
}
