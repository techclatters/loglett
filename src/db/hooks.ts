import { useLiveQuery } from "dexie-react-hooks"

import * as crud from "~db/crud"
import { db } from "~db/db"
import type {
  CustomMoodTag,
  CustomTrackerDef,
  DailyLog,
  Location,
  Person,
  TrackerEntry
} from "~db/types"

/**
 * Reactive Dexie hooks (via dexie-react-hooks) so the UI re-renders whenever
 * the local database changes. Queriers must stay read-only — Dexie rejects
 * writes inside a liveQuery context.
 */

export function useDateEntries(dateId: string): TrackerEntry[] {
  return useLiveQuery(() => crud.getEntriesForDate(dateId), [dateId]) ?? []
}

export function useDailyLog(dateId: string): DailyLog | undefined {
  return useLiveQuery(() => db.dailyLogs.get(dateId), [dateId])
}

export function useCustomTrackers(): CustomTrackerDef[] {
  return useLiveQuery(() => crud.listCustomTrackers(), []) ?? []
}

export function usePeople(): Person[] {
  return useLiveQuery(() => crud.listPeople(), []) ?? []
}

export function useCustomMoodTags(): CustomMoodTag[] {
  return useLiveQuery(() => crud.listCustomMoodTags(), []) ?? []
}

export function useLocations(): Location[] {
  return useLiveQuery(() => crud.listLocations(), []) ?? []
}

export function useEntriesInRange(
  fromDateId: string,
  toDateId: string
): TrackerEntry[] {
  return useLiveQuery(() => crud.getEntriesInRange(fromDateId, toDateId), [
    fromDateId,
    toDateId
  ]) ?? []
}
