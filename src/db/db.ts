import Dexie, { type Table } from "dexie"

import { migrateLegacyThemeConfig } from "~db/migration"
import type {
  CustomMoodTag,
  CustomTrackerDef,
  DailyLog,
  Location,
  MonthlyLog,
  Person,
  TrackerEntry
} from "~db/types"

/**
 * Local-first database. Dexie wraps IndexedDB, giving us the date-range and
 * compound indexing the spec requires (which chrome.storage.local cannot).
 */
export class LoglettDB extends Dexie {
  dailyLogs!: Table<DailyLog, string>
  trackerEntries!: Table<TrackerEntry, string>
  customTrackers!: Table<CustomTrackerDef, string>
  monthlyLogs!: Table<MonthlyLog, string>
  people!: Table<Person, string>
  customMoodTags!: Table<CustomMoodTag, string>
  locations!: Table<Location, string>

  constructor() {
    super("loglett")

    this.version(1).stores({
      dailyLogs: "id, date",
      trackerEntries: "id, dateId, type, timestamp, [type+dateId]",
      customTrackers: "id, name, createdAt",
      monthlyLogs: "id, dateId, updatedAt"
    })

    this.version(2).stores({
      dailyLogs: "id, date",
      trackerEntries: "id, dateId, type, timestamp, [type+dateId]",
      customTrackers: "id, name, createdAt",
      monthlyLogs: "id, dateId, updatedAt",
      people: "id, name, createdAt",
      customMoodTags: "id, name, createdAt"
    })

    this.version(3).stores({
      dailyLogs: "id, date",
      trackerEntries: "id, dateId, type, timestamp, [type+dateId]",
      customTrackers: "id, name, createdAt",
      monthlyLogs: "id, dateId, updatedAt",
      people: "id, name, createdAt",
      customMoodTags: "id, name, createdAt",
      locations: "id, name, createdAt"
    })

    // v4: renamed themeConfig.stickers → decorations and dropped the unused
    // layout/background fields (the daily-view layout moved to a global setting).
    this.version(4)
      .stores({
        dailyLogs: "id, date",
        trackerEntries: "id, dateId, type, timestamp, [type+dateId]",
        customTrackers: "id, name, createdAt",
        monthlyLogs: "id, dateId, updatedAt",
        people: "id, name, createdAt",
        customMoodTags: "id, name, createdAt",
        locations: "id, name, createdAt"
      })
      .upgrade((tx) =>
        tx
          .table("dailyLogs")
          .toCollection()
          .modify((log: DailyLog & { themeConfig?: Record<string, unknown> }) => {
            const legacy = log as unknown as { themeConfig?: Record<string, unknown> }
            legacy.themeConfig = migrateLegacyThemeConfig(legacy.themeConfig)
          })
      )
  }
}

export const db = new LoglettDB()
