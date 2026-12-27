import { computeNetWorkMs } from "~lib/workMath"
import type {
  CustomPayload,
  CustomTrackerDef,
  HealthPayload,
  JournalPayload,
  LocationsPayload,
  MoodPayload,
  PeoplePayload,
  TrackerEntry,
  WorkPayload
} from "~db/types"

/**
 * Pure aggregation helpers. They consume plain entry arrays so the analytics
 * math is fully unit-testable independent of IndexedDB.
 */

export interface WorkSummary {
  totalMs: number
  sessions: number
  activeDays: number
  byDay: Array<{ dateId: string; ms: number }>
}

export function aggregateWork(entries: TrackerEntry[]): WorkSummary {
  const byDay = new Map<string, number>()
  let totalMs = 0
  let sessions = 0

  for (const entry of entries) {
    const p = entry.payload as WorkPayload
    const ms = computeNetWorkMs({
      startTime: p.startTime,
      endTime: p.endTime,
      breaks: p.breaks
    })
    totalMs += ms
    sessions += 1
    byDay.set(entry.dateId, (byDay.get(entry.dateId) ?? 0) + ms)
  }

  return {
    totalMs,
    sessions,
    activeDays: byDay.size,
    byDay: [...byDay.entries()]
      .map(([dateId, ms]) => ({ dateId, ms }))
      .sort((a, b) => a.dateId.localeCompare(b.dateId))
  }
}

export interface MoodSummary {
  avg: number | null
  count: number
  byDay: Array<{ dateId: string; value: number }>
  tagCounts: Record<string, number>
}

export function aggregateMood(entries: TrackerEntry[]): MoodSummary {
  const byDay: Array<{ dateId: string; value: number }> = []
  const tagCounts: Record<string, number> = {}
  let sum = 0

  for (const entry of entries) {
    const p = entry.payload as MoodPayload
    if (typeof p.value !== "number") continue
    sum += p.value
    byDay.push({ dateId: entry.dateId, value: p.value })
    for (const tag of p.tags ?? []) {
      tagCounts[tag] = (tagCounts[tag] ?? 0) + 1
    }
  }

  return {
    avg: byDay.length ? sum / byDay.length : null,
    count: byDay.length,
    byDay: byDay.sort((a, b) => a.dateId.localeCompare(b.dateId)),
    tagCounts
  }
}

export interface HealthSummary {
  sessions: number
  totalMinutes: number
  activeDays: number
  byCategory: Record<string, { count: number; totalMin: number }>
}

export function aggregateHealth(entries: TrackerEntry[]): HealthSummary {
  const byCategory: Record<string, { count: number; totalMin: number }> = {}
  const days = new Set<string>()
  let totalMinutes = 0

  for (const entry of entries) {
    const p = entry.payload as HealthPayload
    const min = p.durationMin ?? 0
    totalMinutes += min
    days.add(entry.dateId)
    const bucket = byCategory[p.category] ?? { count: 0, totalMin: 0 }
    bucket.count += 1
    bucket.totalMin += min
    byCategory[p.category] = bucket
  }

  return {
    sessions: entries.length,
    totalMinutes,
    activeDays: days.size,
    byCategory
  }
}

export interface CustomSeriesPoint {
  dateId: string
  value: number
}

export interface CustomSeries {
  trackerId: string
  trackerName: string
  fieldName: string
  unit?: string
  points: CustomSeriesPoint[]
}

/** Time-series of each numeric field of each custom tracker. */
export function aggregateCustomSeries(
  entries: TrackerEntry[],
  defs: CustomTrackerDef[]
): CustomSeries[] {
  const result: CustomSeries[] = []

  for (const def of defs) {
    for (const field of def.fields) {
      if (field.type !== "number") continue
      const points: CustomSeriesPoint[] = []
      for (const e of entries) {
        const p = e.payload as CustomPayload
        if (p.trackerId !== def.id) continue
        const raw = p.values?.[field.id] ?? ""
        const num = Number.parseFloat(raw)
        if (raw.trim() !== "" && Number.isFinite(num)) {
          points.push({ dateId: e.dateId, value: num })
        }
      }
      if (points.length) {
        points.sort((a, b) => a.dateId.localeCompare(b.dateId))
        result.push({
          trackerId: def.id,
          trackerName: def.name,
          fieldName: field.name,
          unit: field.unit,
          points
        })
      }
    }
  }

  return result
}

/** A name and how often it was logged. */
export interface NamedCount {
  name: string
  count: number
}

/** Count presence days per person, resolved through a name map. */
export function aggregatePeople(
  entries: TrackerEntry[],
  nameMap: Record<string, string>
): NamedCount[] {
  const counts = new Map<string, number>()
  for (const e of entries) {
    const p = e.payload as PeoplePayload
    for (const id of p.personIds ?? []) {
      const name = nameMap[id] ?? id
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

/** Count visit days per location, resolved through a name map. */
export function aggregateLocations(
  entries: TrackerEntry[],
  nameMap: Record<string, string>
): NamedCount[] {
  const counts = new Map<string, number>()
  for (const e of entries) {
    const p = e.payload as LocationsPayload
    for (const id of p.locationIds ?? []) {
      const name = nameMap[id] ?? id
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

export interface JournalSummary {
  count: number
  totalChars: number
}

/** Journal volume: number of entries and total characters written. */
export function aggregateJournal(entries: TrackerEntry[]): JournalSummary {
  let totalChars = 0
  for (const e of entries) {
    totalChars += ((e.payload as JournalPayload).text ?? "").length
  }
  return { count: entries.length, totalChars }
}

/**
 * Length of the current consecutive-day streak ending at (or before) `endId`,
 * given the set of date ids that have any logged activity.
 */
export function computeStreak(activeDateIds: string[], endId: string): number {
  const set = new Set(activeDateIds)
  let cursor = endId
  let streak = 0

  while (set.has(cursor)) {
    streak += 1
    const d = new Date(cursor + "T00:00:00")
    d.setDate(d.getDate() - 1)
    cursor = d.toISOString().slice(0, 10)
  }

  return streak
}

/** A brief per-day digest used by the Home view. */
export interface DaySnapshot {
  count: number
  mood?: number
  hasJournal: boolean
  workMs: number
  personIds: string[]
}

export function buildDaySnapshots(
  entries: TrackerEntry[]
): Record<string, DaySnapshot> {
  const map: Record<string, DaySnapshot> = {}

  for (const e of entries) {
    const snap = map[e.dateId] ?? {
      count: 0,
      hasJournal: false,
      workMs: 0,
      personIds: []
    }
    snap.count += 1
    switch (e.type) {
      case "MOOD":
        snap.mood = (e.payload as MoodPayload).value
        break
      case "JOURNAL":
        snap.hasJournal = true
        break
      case "WORK":
        snap.workMs += computeNetWorkMs({
          startTime: (e.payload as WorkPayload).startTime,
          endTime: (e.payload as WorkPayload).endTime,
          breaks: (e.payload as WorkPayload).breaks
        })
        break
      case "PEOPLE":
        snap.personIds = [...(e.payload as PeoplePayload).personIds]
        break
    }
    map[e.dateId] = snap
  }

  return map
}
