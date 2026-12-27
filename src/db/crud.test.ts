import { beforeEach, describe, expect, it } from "vitest"

import {
  addDecoration,
  createCustomMoodTag,
  createCustomTracker,
  createLocation,
  createPerson,
  defaultThemeConfig,
  deleteCustomMoodTag,
  deleteCustomTracker,
  deleteEntry,
  deleteLocation,
  deletePerson,
  exportBackup,
  getActiveDateIds,
  getEntriesByTypeInRange,
  getEntriesForDate,
  getEntriesForDateAndType,
  getEntriesInRange,
  getOrCreateDailyLog,
  importBackup,
  listCustomMoodTags,
  listCustomTrackers,
  listLocations,
  listPeople,
  newId,
  removeDecoration,
  saveEntry,
  saveMonthlyLog,
  getMonthlyLog,
  updateDecoration,
  updateEntry
} from "~db/crud"
import { db } from "~db/db"
import { getProfileName, setProfileName } from "~lib/profile"
import type { TrackerEntry } from "~db/types"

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

function makeEntry(
  id: string,
  dateId: string,
  type: TrackerEntry["type"]
): TrackerEntry {
  return {
    id,
    dateId,
    timestamp: 0,
    type,
    payload: {} as unknown as TrackerEntry["payload"]
  }
}

beforeEach(() => {
  localStorage.clear()
  return resetDb()
})

describe("daily logs", () => {
  it("creates a log with the default layout and is idempotent", async () => {
    const first = await getOrCreateDailyLog("2026-01-15")
    expect(first.id).toBe("2026-01-15")
    expect(first.themeConfig.decorations).toEqual([])

    const second = await getOrCreateDailyLog("2026-01-15")
    expect(second).toBeTruthy()
    expect(await db.dailyLogs.count()).toBe(1)
  })
})

describe("tracker entries", () => {
  it("stores and retrieves entries for a date, sorted by timestamp", async () => {
    await saveEntry({
      ...makeEntry("b", "2026-01-15", "JOURNAL"),
      timestamp: 2
    })
    await saveEntry({
      ...makeEntry("a", "2026-01-15", "JOURNAL"),
      timestamp: 1
    })

    const entries = await getEntriesForDate("2026-01-15")
    expect(entries.map((e) => e.id)).toEqual(["a", "b"])
  })

  it("filters by type within an inclusive date range", async () => {
    await saveEntry(makeEntry("w1", "2026-01-01", "WORK"))
    await saveEntry(makeEntry("w2", "2026-01-10", "WORK"))
    await saveEntry(makeEntry("w3", "2026-02-01", "WORK"))
    await saveEntry(makeEntry("m1", "2026-01-05", "MOOD"))

    const work = await getEntriesByTypeInRange("WORK", "2026-01-01", "2026-01-31")
    expect(work.map((e) => e.id).sort()).toEqual(["w1", "w2"])
  })

  it("returns unique active date ids", async () => {
    await saveEntry(makeEntry("a", "2026-01-01", "WORK"))
    await saveEntry(makeEntry("b", "2026-01-01", "MOOD"))
    await saveEntry(makeEntry("c", "2026-01-03", "JOURNAL"))

    const ids = await getActiveDateIds("2026-01-01", "2026-01-31")
    expect(ids.sort()).toEqual(["2026-01-01", "2026-01-03"])
  })
})

describe("monthly logs", () => {
  it("saves and retrieves a monthly summary", async () => {
    await saveMonthlyLog("2026-01", "A good start to the year.")
    const log = await getMonthlyLog("2026-01")
    expect(log?.text).toBe("A good start to the year.")
    expect(log?.dateId).toBe("2026-01-01")
  })
})

describe("custom trackers", () => {
  it("creates, lists, and deletes trackers with fields", async () => {
    const created = await createCustomTracker({
      name: "Spending",
      fields: [
        { name: "Amount", type: "number", unit: "$" },
        { name: "Category", type: "text" }
      ]
    })
    expect(created.name).toBe("Spending")
    expect(created.fields).toHaveLength(2)
    expect(created.color).toBeTruthy()

    const all = await listCustomTrackers()
    expect(all).toHaveLength(1)

    await deleteCustomTracker(created.id)
    expect(await listCustomTrackers()).toHaveLength(0)
  })

  it("assigns colors round-robin", async () => {
    const a = await createCustomTracker({
      name: "A",
      fields: [{ name: "Value", type: "number" }]
    })
    const b = await createCustomTracker({
      name: "B",
      fields: [{ name: "Value", type: "number" }]
    })
    expect(a.color).not.toBe(b.color)
  })

  it("skips blank field names", async () => {
    const t = await createCustomTracker({
      name: "Water",
      fields: [{ name: "  ", type: "number" }, { name: "Amount", type: "number", unit: "L" }]
    })
    expect(t.fields).toHaveLength(1)
    expect(t.fields[0].name).toBe("Amount")
  })
})

describe("entry mutations", () => {
  it("updates and deletes entries", async () => {
    await saveEntry(makeEntry("a", "2026-01-15", "JOURNAL"))
    await updateEntry("a", { payload: { text: "updated" } })

    const [e] = await getEntriesForDate("2026-01-15")
    expect((e.payload as { text: string }).text).toBe("updated")

    await deleteEntry("a")
    expect(await getEntriesForDate("2026-01-15")).toHaveLength(0)
  })

  it("fetches entries by date and type", async () => {
    await saveEntry(makeEntry("w", "2026-01-15", "WORK"))
    await saveEntry(makeEntry("m", "2026-01-15", "MOOD"))
    const work = await getEntriesForDateAndType("2026-01-15", "WORK")
    expect(work.map((e) => e.id)).toEqual(["w"])
  })

  it("fetches all entries in a date range", async () => {
    await saveEntry(makeEntry("a", "2026-01-01", "JOURNAL"))
    await saveEntry(makeEntry("b", "2026-01-15", "WORK"))
    await saveEntry(makeEntry("c", "2026-02-01", "MOOD"))
    const all = await getEntriesInRange("2026-01-01", "2026-01-31")
    expect(all.map((e) => e.id).sort()).toEqual(["a", "b"])
  })
})

describe("theme config", () => {
  it("saves a partial theme config without touching the rest", async () => {
    await getOrCreateDailyLog("2026-01-15")
    await addDecoration("2026-01-15", {
      id: "d1",
      kind: "emoji",
      emoji: "🌸",
      x: 10,
      y: 20,
      size: 40,
      rotation: 0
    })
    const log = await db.dailyLogs.get("2026-01-15")
    expect(log?.themeConfig.decorations).toHaveLength(1)
  })

  it("adds, updates, and removes decorations", async () => {
    await addDecoration("2026-01-15", {
      id: "s1",
      kind: "emoji",
      emoji: "🌸",
      x: 10,
      y: 20,
      size: 40,
      rotation: 0
    })
    let log = await db.dailyLogs.get("2026-01-15")
    expect(log?.themeConfig.decorations).toHaveLength(1)

    await updateDecoration("2026-01-15", "s1", { x: 50 })
    log = await db.dailyLogs.get("2026-01-15")
    expect(log?.themeConfig.decorations[0].x).toBe(50)

    await removeDecoration("2026-01-15", "s1")
    log = await db.dailyLogs.get("2026-01-15")
    expect(log?.themeConfig.decorations).toHaveLength(0)
  })
})

describe("helpers", () => {
  it("newId returns a unique non-empty string", () => {
    const a = newId()
    const b = newId()
    expect(a).toBeTruthy()
    expect(a).not.toBe(b)
  })

  it("defaultThemeConfig starts with an empty decoration set", () => {
    expect(defaultThemeConfig()).toEqual({ decorations: [] })
  })
})

describe("people", () => {
  it("creates (deduped), lists, and deletes people", async () => {
    const a = await createPerson("Alice")
    const dup = await createPerson("Alice")
    expect(dup.id).toBe(a.id)
    expect(await listPeople()).toHaveLength(1)

    await deletePerson(a.id)
    expect(await listPeople()).toHaveLength(0)
  })
})

describe("custom mood tags", () => {
  it("creates (deduped), lists, and deletes tags", async () => {
    const tag = await createCustomMoodTag("cozy")
    const dup = await createCustomMoodTag("cozy")
    expect(dup.id).toBe(tag.id)
    expect(await listCustomMoodTags()).toHaveLength(1)

    await deleteCustomMoodTag(tag.id)
    expect(await listCustomMoodTags()).toHaveLength(0)
  })
})

describe("locations", () => {
  it("creates (deduped), lists, and deletes locations", async () => {
    const a = await createLocation("Gym")
    const dup = await createLocation("Gym")
    expect(dup.id).toBe(a.id)
    expect(await listLocations()).toHaveLength(1)

    await deleteLocation(a.id)
    expect(await listLocations()).toHaveLength(0)
  })
})

describe("backup & restore", () => {
  it("round-trips all data including the profile", async () => {
    setProfileName("Scarlett")
    await saveEntry(makeEntry("e1", "2026-01-15", "JOURNAL"))
    await createPerson("Alice")
    await createCustomMoodTag("cozy")

    const json = await exportBackup()
    const parsed = JSON.parse(json)
    expect(parsed.profile).toEqual({ name: "Scarlett" })
    expect(parsed.trackerEntries).toHaveLength(1)
    expect(parsed.people).toHaveLength(1)
    expect(parsed.customMoodTags).toHaveLength(1)

    await resetDb()
    setProfileName("")
    await importBackup(json)

    expect(await db.trackerEntries.count()).toBe(1)
    expect(await db.people.count()).toBe(1)
    expect(await db.customMoodTags.count()).toBe(1)
    expect(getProfileName()).toBe("Scarlett")
  })

  it("rejects malformed JSON", async () => {
    await expect(importBackup("not json")).rejects.toThrow()
  })
})
