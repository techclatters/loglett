import { TRACKER_COLORS } from "~constants/colors"
import type { ModuleKey } from "~constants/trackers"
import { db } from "~db/db"
import type {
  CustomField,
  CustomMoodTag,
  CustomTrackerDef,
  DailyLog,
  Decoration,
  Location,
  MonthlyLog,
  Person,
  ThemeConfig,
  TrackerEntry
} from "~db/types"
import { getModuleLayout, setModuleLayout } from "~lib/modules"
import { dateIdToTimestamp } from "~lib/time"
import { getProfileName, setProfileName } from "~lib/profile"
import { getStoredTheme, storeTheme } from "~theme/theme"

/** Generate a collision-resistant id (crypto.randomUUID is available in pages). */
export function newId(): string {
  return crypto.randomUUID()
}

export function defaultThemeConfig(): ThemeConfig {
  return { decorations: [] }
}

/* ------------------------------------------------------------------ */
/* DailyLog                                                            */
/* ------------------------------------------------------------------ */

export async function getOrCreateDailyLog(dateId: string): Promise<DailyLog> {
  const existing = await db.dailyLogs.get(dateId)
  if (existing) return existing

  const log: DailyLog = {
    id: dateId,
    date: dateIdToTimestamp(dateId),
    themeConfig: defaultThemeConfig()
  }
  await db.dailyLogs.put(log)
  return log
}

export async function saveThemeConfig(
  dateId: string,
  patch: Partial<ThemeConfig>
): Promise<void> {
  const log = await getOrCreateDailyLog(dateId)
  await db.dailyLogs.update(dateId, {
    themeConfig: { ...log.themeConfig, ...patch }
  })
}

export async function addDecoration(
  dateId: string,
  item: Decoration
): Promise<void> {
  const log = await getOrCreateDailyLog(dateId)
  await saveThemeConfig(dateId, {
    decorations: [...log.themeConfig.decorations, item]
  })
}

export async function updateDecoration(
  dateId: string,
  id: string,
  patch: Partial<Decoration>
): Promise<void> {
  const log = await getOrCreateDailyLog(dateId)
  await saveThemeConfig(dateId, {
    decorations: log.themeConfig.decorations.map((d) =>
      d.id === id ? { ...d, ...patch } : d
    )
  })
}

export async function removeDecoration(
  dateId: string,
  id: string
): Promise<void> {
  const log = await getOrCreateDailyLog(dateId)
  await saveThemeConfig(dateId, {
    decorations: log.themeConfig.decorations.filter((d) => d.id !== id)
  })
}

/* ------------------------------------------------------------------ */
/* TrackerEntry                                                        */
/* ------------------------------------------------------------------ */

export async function saveEntry(entry: TrackerEntry): Promise<void> {
  await db.trackerEntries.put(entry)
}

export async function getEntriesForDate(dateId: string): Promise<TrackerEntry[]> {
  return db.trackerEntries.where("dateId").equals(dateId).sortBy("timestamp")
}

export async function getEntriesForDateAndType(
  dateId: string,
  type: TrackerEntry["type"]
): Promise<TrackerEntry[]> {
  return db.trackerEntries
    .where("[type+dateId]")
    .equals([type, dateId])
    .sortBy("timestamp")
}

/** Entries of a given type within an inclusive date-id range. */
export async function getEntriesByTypeInRange(
  type: TrackerEntry["type"],
  fromDateId: string,
  toDateId: string
): Promise<TrackerEntry[]> {
  return db.trackerEntries
    .where("[type+dateId]")
    .between([type, fromDateId], [type, toDateId], true, true)
    .toArray()
}

/** All entries within an inclusive date-id range. */
export async function getEntriesInRange(
  fromDateId: string,
  toDateId: string
): Promise<TrackerEntry[]> {
  return db.trackerEntries
    .where("dateId")
    .between(fromDateId, toDateId, true, true)
    .toArray()
}

export async function deleteEntry(id: string): Promise<void> {
  await db.trackerEntries.delete(id)
}

export async function updateEntry(
  id: string,
  patch: Partial<TrackerEntry>
): Promise<void> {
  await db.trackerEntries.update(id, patch)
}

/** The set of date ids that have any logged entries (for streak calc). */
export async function getActiveDateIds(
  fromDateId: string,
  toDateId: string
): Promise<string[]> {
  const entries = await getEntriesInRange(fromDateId, toDateId)
  return [...new Set(entries.map((e) => e.dateId))]
}

/* ------------------------------------------------------------------ */
/* MonthlyLog                                                          */
/* ------------------------------------------------------------------ */

export async function getMonthlyLog(monthId: string): Promise<MonthlyLog | undefined> {
  return db.monthlyLogs.get(monthId)
}

export async function saveMonthlyLog(
  monthId: string,
  text: string
): Promise<void> {
  const dateId = `${monthId}-01`
  await db.monthlyLogs.put({
    id: monthId,
    dateId,
    text,
    updatedAt: Date.now()
  })
}

/* ------------------------------------------------------------------ */
/* CustomTrackers                                                      */
/* ------------------------------------------------------------------ */

export async function listCustomTrackers(): Promise<CustomTrackerDef[]> {
  return db.customTrackers.orderBy("createdAt").toArray()
}

export async function getCustomTracker(
  id: string
): Promise<CustomTrackerDef | undefined> {
  return db.customTrackers.get(id)
}

export interface NewCustomField {
  name: string
  type: "number" | "text"
  unit?: string
}

export async function createCustomTracker(input: {
  name: string
  fields: NewCustomField[]
  icon?: string
}): Promise<CustomTrackerDef> {
  const count = await db.customTrackers.count()
  const fields: CustomField[] = input.fields
    .filter((f) => f.name.trim())
    .map((f) => ({
      id: newId(),
      name: f.name.trim(),
      type: f.type,
      unit: f.unit?.trim() || undefined
    }))
  const def: CustomTrackerDef = {
    id: newId(),
    name: input.name.trim(),
    fields,
    color: TRACKER_COLORS[count % TRACKER_COLORS.length],
    icon: input.icon?.trim() || "⭐",
    createdAt: Date.now()
  }
  await db.customTrackers.put(def)
  return def
}

export async function deleteCustomTracker(id: string): Promise<void> {
  await db.customTrackers.delete(id)
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export async function listPeople(): Promise<Person[]> {
  return db.people.orderBy("createdAt").toArray()
}

export async function createPerson(name: string): Promise<Person> {
  const trimmed = name.trim()
  const existing = await db.people.where("name").equals(trimmed).first()
  if (existing) return existing
  const person: Person = { id: newId(), name: trimmed, createdAt: Date.now() }
  await db.people.put(person)
  return person
}

export async function deletePerson(id: string): Promise<void> {
  await db.people.delete(id)
}

/* ------------------------------------------------------------------ */
/* Custom mood tags                                                    */
/* ------------------------------------------------------------------ */

export async function listCustomMoodTags(): Promise<CustomMoodTag[]> {
  return db.customMoodTags.orderBy("createdAt").toArray()
}

export async function createCustomMoodTag(name: string): Promise<CustomMoodTag> {
  const trimmed = name.trim()
  const existing = await db.customMoodTags.where("name").equals(trimmed).first()
  if (existing) return existing
  const tag: CustomMoodTag = { id: newId(), name: trimmed, createdAt: Date.now() }
  await db.customMoodTags.put(tag)
  return tag
}

export async function deleteCustomMoodTag(id: string): Promise<void> {
  await db.customMoodTags.delete(id)
}

/* ------------------------------------------------------------------ */
/* Locations                                                           */
/* ------------------------------------------------------------------ */

export async function listLocations(): Promise<Location[]> {
  return db.locations.orderBy("createdAt").toArray()
}

export async function createLocation(name: string): Promise<Location> {
  const trimmed = name.trim()
  const existing = await db.locations.where("name").equals(trimmed).first()
  if (existing) return existing
  const location: Location = { id: newId(), name: trimmed, createdAt: Date.now() }
  await db.locations.put(location)
  return location
}

export async function deleteLocation(id: string): Promise<void> {
  await db.locations.delete(id)
}

/* ------------------------------------------------------------------ */
/* Backup / restore                                                    */
/* ------------------------------------------------------------------ */

export interface BackupData {
  version: number
  exportedAt: number
  profile?: { name?: string }
  settings?: { theme?: string; moduleLayout?: ModuleKey[] }
  dailyLogs: DailyLog[]
  trackerEntries: TrackerEntry[]
  customTrackers: CustomTrackerDef[]
  monthlyLogs: MonthlyLog[]
  people: Person[]
  customMoodTags: CustomMoodTag[]
  locations: Location[]
}

export async function exportBackup(): Promise<string> {
  const [
    dailyLogs,
    trackerEntries,
    customTrackers,
    monthlyLogs,
    people,
    customMoodTags,
    locations
  ] = await Promise.all([
    db.dailyLogs.toArray(),
    db.trackerEntries.toArray(),
    db.customTrackers.toArray(),
    db.monthlyLogs.toArray(),
    db.people.toArray(),
    db.customMoodTags.toArray(),
    db.locations.toArray()
  ])

  return JSON.stringify({
    version: 1,
    exportedAt: Date.now(),
    profile: { name: getProfileName() },
    settings: { theme: getStoredTheme(), moduleLayout: getModuleLayout() },
    dailyLogs,
    trackerEntries,
    customTrackers,
    monthlyLogs,
    people,
    customMoodTags,
    locations
  } satisfies BackupData)
}

/** Replace all local data with the contents of a backup (validates shape). */
export async function importBackup(json: string): Promise<void> {
  const data = JSON.parse(json) as Partial<BackupData>
  if (typeof data !== "object" || data === null) throw new Error("Invalid backup")

  const tables = [
    db.dailyLogs,
    db.trackerEntries,
    db.customTrackers,
    db.monthlyLogs,
    db.people,
    db.customMoodTags,
    db.locations
  ] as const

  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((t) => t.clear()))
    await db.dailyLogs.bulkPut(data.dailyLogs ?? [])
    await db.trackerEntries.bulkPut(data.trackerEntries ?? [])
    await db.customTrackers.bulkPut(data.customTrackers ?? [])
    await db.monthlyLogs.bulkPut(data.monthlyLogs ?? [])
    await db.people.bulkPut(data.people ?? [])
    await db.customMoodTags.bulkPut(data.customMoodTags ?? [])
    await db.locations.bulkPut(data.locations ?? [])
  })

  // Adopt the backup's owner so "whose log is this" travels with the data.
  setProfileName(data.profile?.name ?? "")
  // Restore preferences too (theme + module layout).
  if (data.settings?.theme) storeTheme(data.settings.theme as "light" | "dark" | "system")
  if (Array.isArray(data.settings?.moduleLayout)) {
    setModuleLayout(data.settings.moduleLayout)
  }
}
