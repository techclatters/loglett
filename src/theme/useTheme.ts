import { useCallback, useEffect, useState } from "react"

import {
  applyTheme,
  getStoredTheme,
  storeTheme,
  type ResolvedTheme,
  type ThemePref
} from "~theme/theme"

/**
 * Light/dark theme hook. Persists the user's preference and reacts to system
 * changes while in "system" mode.
 */
export function useTheme() {
  const [pref, setPrefState] = useState<ThemePref>(getStoredTheme)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  )

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  const resolved: ResolvedTheme =
    pref === "system" ? (systemDark ? "dark" : "light") : pref

  useEffect(() => {
    applyTheme(resolved)
  }, [resolved])

  const setPref = useCallback((next: ThemePref) => {
    storeTheme(next)
    setPrefState(next)
  }, [])

  return { pref, resolved, setPref }
}
