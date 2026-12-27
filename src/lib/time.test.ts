import { describe, expect, it } from "vitest"

import {
  dateIdToTimestamp,
  eachDateId,
  formatClock,
  formatDateLabel,
  formatMonthLabel,
  fromDateId,
  getCalendarDays,
  isSameMonthId,
  shiftDateId,
  startOfMonthId,
  startOfWeekId,
  startOfYearId,
  toDateId,
  todayId,
  weekdayShort
} from "~lib/time"

describe("date-id conversion", () => {
  it("formats a local Date to YYYY-MM-DD", () => {
    expect(toDateId(new Date(2026, 0, 15))).toBe("2026-01-15")
  })

  it("parses YYYY-MM-DD back to a local midnight Date", () => {
    const d = fromDateId("2026-01-15")
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(0)
    expect(d.getDate()).toBe(15)
    expect(d.getHours()).toBe(0)
  })

  it("round-trips a timestamp through the id", () => {
    const id = "2026-07-04"
    expect(toDateId(new Date(dateIdToTimestamp(id)))).toBe(id)
  })
})

describe("shiftDateId", () => {
  it("adds and subtracts days", () => {
    expect(shiftDateId("2026-01-15", 1)).toBe("2026-01-16")
    expect(shiftDateId("2026-01-15", -1)).toBe("2026-01-14")
  })

  it("crosses month boundaries", () => {
    expect(shiftDateId("2026-01-31", 1)).toBe("2026-02-01")
    expect(shiftDateId("2026-03-01", -1)).toBe("2026-02-28")
  })
})

describe("eachDateId", () => {
  it("enumerates an inclusive range", () => {
    expect(eachDateId("2026-01-01", "2026-01-03")).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03"
    ])
  })

  it("returns an empty array for a reversed range", () => {
    expect(eachDateId("2026-01-03", "2026-01-01")).toEqual([])
  })
})

describe("startOfWeekId", () => {
  it("returns the Sunday on or before the date", () => {
    // 2026-01-15 is a Thursday; the preceding Sunday is 2026-01-11.
    expect(startOfWeekId("2026-01-15")).toBe("2026-01-11")
  })
})

describe("getCalendarDays", () => {
  it("always returns a stable 42-day grid", () => {
    const days = getCalendarDays(2026, 0)
    expect(days).toHaveLength(42)
  })

  it("starts on the Sunday of the week containing the 1st", () => {
    const days = getCalendarDays(2026, 0)
    // 2026-01-01 is a Thursday → grid starts Sunday 2025-12-28.
    expect(days[0].getFullYear()).toBe(2025)
    expect(days[0].getMonth()).toBe(11)
    expect(days[0].getDate()).toBe(28)
  })

  it("covers every day of the month", () => {
    const days = getCalendarDays(2026, 0)
    const ids = days.map(toDateId)
    expect(ids).toContain("2026-01-01")
    expect(ids).toContain("2026-01-31")
  })
})

describe("start-of-period ids", () => {
  it("returns the first day of the month", () => {
    expect(startOfMonthId("2026-01-15")).toBe("2026-01-01")
  })

  it("returns the first day of the year", () => {
    expect(startOfYearId("2026-07-04")).toBe("2026-01-01")
  })
})

describe("todayId", () => {
  it("formats an injected date", () => {
    expect(todayId(new Date(2026, 0, 15))).toBe("2026-01-15")
  })

  it("defaults to the current local date", () => {
    expect(todayId()).toBe(toDateId(new Date()))
  })
})

describe("formatClock", () => {
  it("formats morning and afternoon times", () => {
    expect(formatClock(new Date(2026, 0, 15, 9, 5).getTime())).toBe("9:05 AM")
    expect(formatClock(new Date(2026, 0, 15, 21, 5).getTime())).toBe("9:05 PM")
  })

  it("handles noon and midnight", () => {
    expect(formatClock(new Date(2026, 0, 15, 12, 0).getTime())).toBe("12:00 PM")
    expect(formatClock(new Date(2026, 0, 15, 0, 30).getTime())).toBe("12:30 AM")
  })
})

describe("labels", () => {
  it("formats a full date label", () => {
    expect(formatDateLabel("2026-01-15")).toBe("Thursday, January 15")
  })

  it("formats a month label", () => {
    expect(formatMonthLabel(2026, 0)).toBe("January 2026")
  })

  it("formats a short weekday", () => {
    expect(weekdayShort(new Date(2026, 0, 15))).toBe("Thu")
  })
})

describe("isSameMonthId", () => {
  it("detects same and different months", () => {
    expect(isSameMonthId("2026-01-15", "2026-01-31")).toBe(true)
    expect(isSameMonthId("2026-01-31", "2026-02-01")).toBe(false)
  })
})
