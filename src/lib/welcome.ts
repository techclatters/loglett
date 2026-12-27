import { WELCOME_STORAGE_KEY } from "~constants/trackers"

/** Whether the first-run welcome has already been shown/dismissed. */
export function isWelcomeSeen(): boolean {
  try {
    return localStorage.getItem(WELCOME_STORAGE_KEY) === "seen"
  } catch {
    return true
  }
}

/** Marks the welcome as seen so it never shows again. */
export function markWelcomeSeen(): void {
  try {
    localStorage.setItem(WELCOME_STORAGE_KEY, "seen")
  } catch {
    /* storage unavailable */
  }
}
