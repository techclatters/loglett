import { describe, expect, it } from "vitest"

import type { CustomTrackerDef } from "~db/types"
import {
  aggregateCustomSeries,
  aggregateHealth,
  aggregateJournal,
  aggregateLocations,
  aggregateMood,
  aggregatePeople,
  aggregateWork,
  buildDaySnapshots,
  computeStreak
} from "~lib/aggregation"
import type { TrackerEntry } from "~db/types"

const H = 3_600_000
const M = 60_000

function entry(
  id: string,
  dateId: string,
  type: TrackerEntry["type"],
  payload: TrackerEntry["payload"]
): TrackerEntry {
  return { id, dateId, timestamp: 0, type, payload }
}

describe("aggregateWork", () => {
  it("sums net durations and counts sessions/active days", () => {
    const entries = [
      entry("a", "2026-01-01", "WORK", {
        startTime: 0,
        endTime: 2 * H,
        breaks: []
      }),
      entry("b", "2026-01-01", "WORK", {
        startTime: 0,
        endTime: H,
        breaks: [{ id: "b1", start: 0, end: 30 * M }]
      }),
      entry("c", "2026-01-02", "WORK", {
        startTime: 0,
        endTime: H,
        breaks: []
      })
    ]

    const summary = aggregateWork(entries)
    expect(summary.sessions).toBe(3)
    expect(summary.activeDays).toBe(2)
    expect(summary.totalMs).toBe(2 * H + 30 * M + H)
  })

  it("sorts byDay chronologically", () => {
    const entries = [
      entry("a", "2026-01-03", "WORK", {
        startTime: 0,
        endTime: H,
        breaks: []
      }),
      entry("b", "2026-01-01", "WORK", {
        startTime: 0,
        endTime: H,
        breaks: []
      })
    ]
    const byDay = aggregateWork(entries).byDay
    expect(byDay.map((d) => d.dateId)).toEqual(["2026-01-01", "2026-01-03"])
  })
})

describe("aggregateMood", () => {
  it("computes average, count, and tag counts", () => {
    const entries = [
      entry("a", "2026-01-01", "MOOD", { value: 2, tags: ["sad", "tired"] }),
      entry("b", "2026-01-02", "MOOD", { value: 4, tags: ["happy"] }),
      entry("c", "2026-01-03", "MOOD", { value: 3, tags: ["happy"] })
    ]

    const summary = aggregateMood(entries)
    expect(summary.avg).toBe(3)
    expect(summary.count).toBe(3)
    expect(summary.tagCounts).toEqual({ sad: 1, tired: 1, happy: 2 })
  })

  it("returns a null average for no entries", () => {
    expect(aggregateMood([]).avg).toBeNull()
  })
})

describe("aggregateHealth", () => {
  it("totals minutes and buckets by category", () => {
    const entries = [
      entry("a", "2026-01-01", "HEALTH", {
        category: "yoga",
        durationMin: 30,
        intensity: "low"
      }),
      entry("b", "2026-01-01", "HEALTH", {
        category: "cardio",
        durationMin: 45,
        intensity: "high"
      }),
      entry("c", "2026-01-02", "HEALTH", {
        category: "yoga",
        durationMin: 15,
        intensity: "medium"
      })
    ]

    const summary = aggregateHealth(entries)
    expect(summary.sessions).toBe(3)
    expect(summary.activeDays).toBe(2)
    expect(summary.totalMinutes).toBe(90)
    expect(summary.byCategory.yoga).toEqual({ count: 2, totalMin: 45 })
    expect(summary.byCategory.cardio).toEqual({ count: 1, totalMin: 45 })
  })
})

describe("computeStreak", () => {
  it("counts consecutive days ending at endId", () => {
    const active = ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-05"]
    expect(computeStreak(active, "2026-01-05")).toBe(1)
    expect(computeStreak(active, "2026-01-03")).toBe(3)
  })

  it("returns 0 when endId is not active", () => {
    expect(computeStreak(["2026-01-01"], "2026-01-02")).toBe(0)
  })
})

describe("aggregateCustomSeries", () => {
  it("builds a time-series per numeric field", () => {
    const defs: CustomTrackerDef[] = [
      {
        id: "t1",
        name: "Spending",
        fields: [
          { id: "amt", name: "Amount", type: "number", unit: "$" },
          { id: "cat", name: "Category", type: "text" }
        ],
        color: "#000",
        icon: "⭐",
        createdAt: 0
      }
    ]
    const entries = [
      entry("a", "2026-01-01", "CUSTOM", {
        trackerId: "t1",
        values: { amt: "5", cat: "Food" },
        label: "Amount: 5 $"
      }),
      entry("b", "2026-01-02", "CUSTOM", {
        trackerId: "t1",
        values: { amt: "3", cat: "Food" },
        label: "Amount: 3 $"
      })
    ]

    const series = aggregateCustomSeries(entries, defs)
    expect(series).toHaveLength(1)
    expect(series[0].fieldName).toBe("Amount")
    expect(series[0].unit).toBe("$")
    expect(series[0].points).toEqual([
      { dateId: "2026-01-01", value: 5 },
      { dateId: "2026-01-02", value: 3 }
    ])
  })

  it("skips text-only trackers", () => {
    const defs: CustomTrackerDef[] = [
      {
        id: "t1",
        name: "Notes",
        fields: [{ id: "n", name: "Note", type: "text" }],
        color: "#000",
        icon: "⭐",
        createdAt: 0
      }
    ]
    const entries = [
      entry("a", "2026-01-01", "CUSTOM", {
        trackerId: "t1",
        values: { n: "hi" },
        label: "Note: hi"
      })
    ]
    expect(aggregateCustomSeries(entries, defs)).toEqual([])
  })
})

describe("buildDaySnapshots", () => {
  it("builds a brief per-day digest", () => {
    const entries = [
      entry("a", "2026-01-01", "MOOD", { value: 4, tags: ["happy"] }),
      entry("b", "2026-01-01", "WORK", { startTime: 0, endTime: H, breaks: [] }),
      entry("c", "2026-01-02", "PEOPLE", { personIds: ["p1", "p2"] }),
      entry("d", "2026-01-02", "JOURNAL", { text: "hi" })
    ]

    const snaps = buildDaySnapshots(entries)
    expect(snaps["2026-01-01"]).toMatchObject({ count: 2, mood: 4, workMs: H })
    expect(snaps["2026-01-02"]).toMatchObject({
      count: 2,
      hasJournal: true,
      personIds: ["p1", "p2"]
    })
  })

  it("returns an empty map for no entries", () => {
    expect(buildDaySnapshots([])).toEqual({})
  })
})

describe("aggregatePeople", () => {
  it("counts presence days per person", () => {
    const entries = [
      entry("a", "2026-01-01", "PEOPLE", { personIds: ["p1", "p2"] }),
      entry("b", "2026-01-02", "PEOPLE", { personIds: ["p1"] })
    ]
    expect(aggregatePeople(entries, { p1: "Alice", p2: "Bob" })).toEqual([
      { name: "Alice", count: 2 },
      { name: "Bob", count: 1 }
    ])
  })

  it("falls back to the id for unknown people", () => {
    const entries = [entry("a", "2026-01-01", "PEOPLE", { personIds: ["p9"] })]
    expect(aggregatePeople(entries, {})).toEqual([{ name: "p9", count: 1 }])
  })
})

describe("aggregateLocations", () => {
  it("counts visit days per location", () => {
    const entries = [
      entry("a", "2026-01-01", "LOCATIONS", { locationIds: ["l1"] }),
      entry("b", "2026-01-02", "LOCATIONS", { locationIds: ["l1", "l2"] })
    ]
    expect(aggregateLocations(entries, { l1: "Gym", l2: "Cafe" })).toEqual([
      { name: "Gym", count: 2 },
      { name: "Cafe", count: 1 }
    ])
  })
})

describe("aggregateJournal", () => {
  it("counts entries and characters", () => {
    const entries = [
      entry("a", "2026-01-01", "JOURNAL", { text: "hello" }),
      entry("b", "2026-01-02", "JOURNAL", { text: "world" })
    ]
    expect(aggregateJournal(entries)).toEqual({ count: 2, totalChars: 10 })
  })

  it("returns zeros for no entries", () => {
    expect(aggregateJournal([])).toEqual({ count: 0, totalChars: 0 })
  })
})
