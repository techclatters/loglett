import type {
  HealthCategory,
  Intensity,
  TrackerType
} from "~constants/trackers"

/**
 * A single day's "page". `id` is the local-date key `YYYY-MM-DD`.
 * `themeConfig` holds the junk-book decorations (stickers + photos).
 */
export interface DailyLog {
  id: string
  date: number
  themeConfig: ThemeConfig
  monthlySummary?: string
}

export interface ThemeConfig {
  /** Pasted decorations: emoji stickers and instant-camera photos. */
  decorations: Decoration[]
}

/** A pasted decoration on the journal page (emoji sticker or photo print). */
export interface Decoration {
  id: string
  kind: "emoji" | "photo"
  /** Emoji, for `kind: "emoji"`. */
  emoji?: string
  /** Image data URL, for `kind: "photo"`. */
  src?: string
  /** Optional handwritten caption under a photo print. */
  caption?: string
  /** Position as percentage (0–100) within the journal paste area. */
  x: number
  y: number
  /** Emoji font-size or photo width, in px. */
  size: number
  /** Rotation in degrees, for the junk look. */
  rotation: number
}

/** A single tracked event, linked to a day by `dateId`. */
export interface TrackerEntry {
  id: string
  dateId: string
  timestamp: number
  type: TrackerType
  payload: Payload
}

export interface JournalPayload {
  text: string
}

export interface WorkPayload {
  startTime: number
  endTime?: number
  breaks: WorkBreak[]
  netDurationMs?: number
}

export interface WorkBreak {
  id: string
  start: number
  end?: number
  reason?: string
}

export interface MoodPayload {
  /** 1–5 slider value. */
  value: number
  tags: string[]
}

export interface HealthPayload {
  category: HealthCategory
  durationMin?: number
  intensity?: Intensity
  note?: string
}

export interface CustomPayload {
  trackerId: string
  /** Field id → entered value (string). */
  values: Record<string, string>
  /** Precomputed display label (e.g. "Amount: $50 · Category: Food"). */
  label: string
}

export interface PeoplePayload {
  /** Ids of the people who were present on this day. */
  personIds: string[]
}

export interface LocationsPayload {
  /** Ids of the locations visited on this day. */
  locationIds: string[]
}

export type Payload =
  | JournalPayload
  | WorkPayload
  | MoodPayload
  | HealthPayload
  | CustomPayload
  | PeoplePayload
  | LocationsPayload

export interface CustomField {
  id: string
  name: string
  type: "number" | "text"
  unit?: string
}

/** A user-defined, multi-field tracker definition. */
export interface CustomTrackerDef {
  id: string
  name: string
  fields: CustomField[]
  color: string
  icon: string
  createdAt: number
}

/** A person the user logs interactions with. */
export interface Person {
  id: string
  name: string
  createdAt: number
}

/** A location the user logs. */
export interface Location {
  id: string
  name: string
  createdAt: number
}

/** A user-added mood tag (on top of the default `MOOD_TAGS`). */
export interface CustomMoodTag {
  id: string
  name: string
  createdAt: number
}

/** A reflective monthly summary entry, keyed by `YYYY-MM`. */
export interface MonthlyLog {
  id: string
  /** First day of the month as `YYYY-MM-DD` for date-range queries. */
  dateId: string
  text: string
  updatedAt: number
}
