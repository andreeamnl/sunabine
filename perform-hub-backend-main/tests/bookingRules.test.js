import { describe, expect, it } from "vitest"
import { eventStartsAt, hoursUntilEvent } from "../utils/bookingRules.js"

describe("Event times in Moldovan local time", () => {
  it("handles summer time (UTC+3)", () => {
    expect(eventStartsAt("2026-07-01", "18:00").toISOString()).toBe("2026-07-01T15:00:00.000Z")
  })

  it("handles winter time (UTC+2)", () => {
    expect(eventStartsAt("2026-01-15", "18:00").toISOString()).toBe("2026-01-15T16:00:00.000Z")
  })

  it("measures the hours left until a booking starts", () => {
    const now = new Date("2026-01-13T16:00:00.000Z") // 18:00 in Chișinău
    expect(hoursUntilEvent({ date: "2026-01-15", timeSlot: { start: "18:00" } }, now)).toBe(48)
    expect(hoursUntilEvent({ date: "2026-01-15", timeSlot: { start: "17:00" } }, now)).toBe(47)
  })
})
