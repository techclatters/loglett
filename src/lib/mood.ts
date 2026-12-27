import { MOOD_EMOJI, MOOD_MAX, MOOD_MIN } from "~constants/trackers"

/** Shown when no mood has been chosen yet. */
export const UNSET_MOOD_EMOJI = "🤔"

/**
 * The emoji for a mood value — the nearest integer's emoji. Returns 🤔 when the
 * value is unset (0 or NaN).
 */
export function moodEmoji(value: number): string {
  if (!value || Number.isNaN(value)) return UNSET_MOOD_EMOJI
  const clamped = Math.min(MOOD_MAX, Math.max(MOOD_MIN, value))
  return MOOD_EMOJI[Math.round(clamped)]
}

/** Format a (possibly fractional) mood value for display, e.g. 4.7. */
export function formatMood(value: number): string {
  return String(Number(value.toFixed(1)))
}
