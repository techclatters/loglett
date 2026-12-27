import type { ModuleKey } from "~constants/trackers"

/**
 * Single source of truth for the brand/module accent colors. These values are
 * used across module headers, the analytics charts, and custom-tracker
 * coloring, so they must not be duplicated inline.
 */
export const ACCENT = "#E07A5F" // terracotta
export const BLUE = "#6C9BCB" // work/time
export const SAGE = "#81B29A"
export const GOLD = "#F2CC8F"
export const SLATE = "#8E9AAF"
export const MAUVE = "#C08BAE"
export const STEEL = "#5D8AA8"
export const AMBER = "#E4A853"

/** Accent tint for each daily-view module's header. */
export const MODULE_TINTS: Record<ModuleKey, string> = {
  JOURNAL: ACCENT,
  WORK: BLUE,
  MOOD: MAUVE,
  HEALTH: SAGE,
  CUSTOM: GOLD,
  PEOPLE: STEEL,
  LOCATIONS: AMBER,
  ALBUM: AMBER
}

/** Palette assigned round-robin to custom trackers on creation. */
export const TRACKER_COLORS = [ACCENT, SAGE, GOLD, SLATE, MAUVE, BLUE]
