import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"

import { getOrCreateDailyLog, saveEntry } from "~db/crud"
import { db } from "~db/db"
import {
  useCustomMoodTags,
  useCustomTrackers,
  useDailyLog,
  useDateEntries,
  useEntriesInRange,
  useLocations,
  usePeople
} from "~db/hooks"

async function resetDb() {
  await Promise.all([
    db.dailyLogs.clear(),
    db.trackerEntries.clear(),
    db.customTrackers.clear(),
    db.monthlyLogs.clear(),
    db.people.clear(),
    db.customMoodTags.clear(),
    db.locations.clear()
  ])
}

beforeEach(resetDb)

describe("useDateEntries", () => {
  it("reflects saved entries for the date", async () => {
    await saveEntry({
      id: "1",
      dateId: "2026-01-15",
      timestamp: 1,
      type: "JOURNAL",
      payload: { text: "hi" }
    })

    const { result } = renderHook(() => useDateEntries("2026-01-15"))
    await waitFor(() => expect(result.current).toHaveLength(1))
    expect(result.current[0].id).toBe("1")
  })
})

describe("useDailyLog", () => {
  it("reads the day's log (created outside the query)", async () => {
    await getOrCreateDailyLog("2026-01-20")
    const { result } = renderHook(() => useDailyLog("2026-01-20"))
    await waitFor(() => expect(result.current?.id).toBe("2026-01-20"))
    expect(result.current?.themeConfig.decorations).toEqual([])
  })
})

describe("useCustomTrackers", () => {
  it("returns an array (empty when none exist)", async () => {
    const { result } = renderHook(() => useCustomTrackers())
    await waitFor(() => expect(Array.isArray(result.current)).toBe(true))
    expect(result.current).toHaveLength(0)
  })
})

describe("useLocations", () => {
  it("returns an array (empty when none exist)", async () => {
    const { result } = renderHook(() => useLocations())
    await waitFor(() => expect(Array.isArray(result.current)).toBe(true))
    expect(result.current).toHaveLength(0)
  })
})

describe("usePeople", () => {
  it("returns an array (empty when none exist)", async () => {
    const { result } = renderHook(() => usePeople())
    await waitFor(() => expect(Array.isArray(result.current)).toBe(true))
    expect(result.current).toHaveLength(0)
  })
})

describe("useCustomMoodTags", () => {
  it("returns an array (empty when none exist)", async () => {
    const { result } = renderHook(() => useCustomMoodTags())
    await waitFor(() => expect(Array.isArray(result.current)).toBe(true))
    expect(result.current).toHaveLength(0)
  })
})

describe("useEntriesInRange", () => {
  it("returns entries within the date range", async () => {
    await saveEntry({
      id: "1",
      dateId: "2026-01-10",
      timestamp: 1,
      type: "JOURNAL",
      payload: { text: "hi" }
    })
    await saveEntry({
      id: "2",
      dateId: "2026-02-10",
      timestamp: 1,
      type: "JOURNAL",
      payload: { text: "outside" }
    })

    const { result } = renderHook(() =>
      useEntriesInRange("2026-01-01", "2026-01-31")
    )
    await waitFor(() => expect(result.current).toHaveLength(1))
    expect(result.current[0].id).toBe("1")
  })
})
