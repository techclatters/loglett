/**
 * Single source of truth for tracker types, mood tags, health categories,
 * and other domain constants. No magic strings anywhere else.
 */

export const TRACKER_TYPES = [
  "JOURNAL",
  "WORK",
  "MOOD",
  "HEALTH",
  "CUSTOM",
  "PEOPLE",
  "LOCATIONS"
] as const

export type TrackerType = (typeof TRACKER_TYPES)[number]

/** Modules shown on the daily canvas. ALBUM is a display-only gallery (no entries). */
export const MODULE_KEYS = [...TRACKER_TYPES, "ALBUM"] as const

export type ModuleKey = (typeof MODULE_KEYS)[number]

/** Human-friendly label for each module. */
export const MODULE_LABELS: Record<ModuleKey, string> = {
  JOURNAL: "Journal",
  WORK: "Work & Time",
  MOOD: "Mood & Vibe",
  HEALTH: "Health",
  CUSTOM: "Custom",
  PEOPLE: "People",
  LOCATIONS: "Locations",
  ALBUM: "Album"
}

export const MODULE_ICONS: Record<ModuleKey, string> = {
  JOURNAL: "📓",
  WORK: "⏱️",
  MOOD: "🌈",
  HEALTH: "💪",
  CUSTOM: "✨",
  PEOPLE: "👥",
  LOCATIONS: "📍",
  ALBUM: "📷"
}

/** Default ordering of modules on the daily canvas (the "junk book" page). */
export const DEFAULT_LAYOUT: ModuleKey[] = [
  "JOURNAL",
  "MOOD",
  "LOCATIONS",
  "PEOPLE",
  "HEALTH",
  "WORK",
  "ALBUM",
  "CUSTOM"
]

/** Mood slider scale (1 = worst, 5 = best). */
export const MOOD_LEVELS = [1, 2, 3, 4, 5] as const
export const MOOD_MIN = 1
export const MOOD_MAX = 5

export const MOOD_EMOJI: Record<number, string> = {
  1: "😞",
  2: "😕",
  3: "😐",
  4: "🙂",
  5: "😄"
}

/** Balanced mood tags: 6 positive / 6 negative. */
export const MOOD_TAGS = [
  // positive
  "happy",
  "excited",
  "grateful",
  "calm",
  "relaxed",
  "energetic",
  // negative
  "anxious",
  "stressed",
  "tired",
  "angry",
  "sad",
  "sick"
] as const

export type MoodTag = (typeof MOOD_TAGS)[number]

export const HEALTH_CATEGORIES = [
  "weightlifting",
  "cardio",
  "yoga",
  "walking",
  "running",
  "cycling",
  "swimming",
  "other"
] as const

export type HealthCategory = (typeof HEALTH_CATEGORIES)[number]

export const HEALTH_CATEGORY_EMOJI: Record<HealthCategory, string> = {
  weightlifting: "🏋️",
  cardio: "🚴",
  yoga: "🧘",
  walking: "🚶",
  running: "🏃",
  cycling: "🚵",
  swimming: "🏊",
  other: "❤️"
}

export const INTENSITY_LEVELS = ["low", "medium", "high"] as const
export type Intensity = (typeof INTENSITY_LEVELS)[number]

/** Emoji sticker palette for the junk-book personalization feature. */
export const STICKER_EMOJIS = [
  "🌸",
  "🍓",
  "⭐",
  "🐸",
  "🍄",
  "🌙",
  "☕",
  "🎧",
  "🦋",
  "🌿",
  "📎",
  "💌"
]

/** Storage key for theme preference (localStorage). */
export const THEME_STORAGE_KEY = "loglett.theme"

/** Storage key for the journal owner's name (localStorage). */
export const PROFILE_STORAGE_KEY = "loglett.profile"

/** Storage key for the daily-view module layout (localStorage). */
export const MODULE_STORAGE_KEY = "loglett.modules"

/** Storage key marking the first-run welcome as seen (localStorage). */
export const WELCOME_STORAGE_KEY = "loglett.welcome"
