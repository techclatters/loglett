import { describe, expect, it } from "vitest"

import {
  computeNetWorkMs,
  formatDurationMs,
  hhmmToMs,
  toHHMM
} from "~lib/workMath"

const H = 3_600_000
const M = 60_000

describe("computeNetWorkMs", () => {
  it("returns elapsed time for a simple closed session", () => {
    expect(computeNetWorkMs({ startTime: 0, endTime: 2 * H, breaks: [] })).toBe(
      2 * H
    )
  })

  it("treats a missing end as an open session running until `now`", () => {
    expect(
      computeNetWorkMs({ startTime: 0, breaks: [], now: 90 * M })
    ).toBe(90 * M)
  })

  it("subtracts a single break inside the window", () => {
    expect(
      computeNetWorkMs({
        startTime: 0,
        endTime: 2 * H,
        breaks: [{ start: H, end: H + 30 * M }]
      })
    ).toBe(90 * M)
  })

  it("clamps breaks that start before the session", () => {
    expect(
      computeNetWorkMs({
        startTime: H,
        endTime: 2 * H,
        breaks: [{ start: 0, end: H + 30 * M }]
      })
    ).toBe(30 * M)
  })

  it("clamps breaks that end after the session", () => {
    expect(
      computeNetWorkMs({
        startTime: 0,
        endTime: H,
        breaks: [{ start: 30 * M, end: 2 * H }]
      })
    ).toBe(30 * M)
  })

  it("treats an open break as running until `now`", () => {
    expect(
      computeNetWorkMs({
        startTime: 0,
        endTime: 2 * H,
        breaks: [{ start: 30 * M }],
        now: H
      })
    ).toBe(90 * M)
  })

  it("sums multiple (non-overlapping) breaks", () => {
    expect(
      computeNetWorkMs({
        startTime: 0,
        endTime: 4 * H,
        breaks: [
          { start: H, end: H + 30 * M },
          { start: 2 * H, end: 2 * H + 45 * M }
        ]
      })
    ).toBe(4 * H - 75 * M)
  })

  it("returns 0 for a zero-length or negative session", () => {
    expect(computeNetWorkMs({ startTime: H, endTime: H, breaks: [] })).toBe(0)
    expect(computeNetWorkMs({ startTime: 2 * H, endTime: H, breaks: [] })).toBe(
      0
    )
  })

  it("never returns a negative value even if breaks exceed the window", () => {
    expect(
      computeNetWorkMs({
        startTime: 0,
        endTime: H,
        breaks: [{ start: 0, end: 3 * H }]
      })
    ).toBe(0)
  })

  it("returns 0 for a non-finite start time", () => {
    expect(computeNetWorkMs({ startTime: NaN, endTime: H, breaks: [] })).toBe(0)
  })
})

describe("formatDurationMs", () => {
  it("formats sub-hour durations in minutes", () => {
    expect(formatDurationMs(0)).toBe("0m")
    expect(formatDurationMs(45 * M)).toBe("45m")
  })

  it("formats whole hours without a minute suffix", () => {
    expect(formatDurationMs(2 * H)).toBe("2h")
  })

  it("formats combined hours and minutes", () => {
    expect(formatDurationMs(7 * H + 30 * M)).toBe("7h 30m")
  })

  it("rounds to the nearest minute", () => {
    expect(formatDurationMs(30 * M + 40_000)).toBe("31m")
  })
})

describe("toHHMM", () => {
  it("pads zero durations", () => {
    expect(toHHMM(0)).toBe("00:00")
  })

  it("formats hours and minutes", () => {
    expect(toHHMM(7 * H + 30 * M)).toBe("07:30")
  })

  it("does not wrap hours beyond 24", () => {
    expect(toHHMM(25 * H)).toBe("25:00")
  })
})

describe("hhmmToMs", () => {
  it("converts HH:MM to milliseconds", () => {
    expect(hhmmToMs("09:00")).toBe(9 * H)
    expect(hhmmToMs("00:30")).toBe(30 * M)
  })

  it("returns 0 for malformed input", () => {
    expect(hhmmToMs("nope")).toBe(0)
    expect(hhmmToMs("")).toBe(0)
  })
})
