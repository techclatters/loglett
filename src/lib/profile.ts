import { PROFILE_STORAGE_KEY } from "~constants/trackers"

/** The journal owner's name (a single value identifying whose log this is). */
export function getProfileName(): string {
  try {
    return localStorage.getItem(PROFILE_STORAGE_KEY) ?? ""
  } catch {
    return ""
  }
}

export function setProfileName(name: string): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, name.trim())
  } catch {
    /* storage unavailable */
  }
}
