import {
  DEFAULT_LAYOUT,
  MODULE_KEYS,
  MODULE_STORAGE_KEY,
  type ModuleKey
} from "~constants/trackers"

/**
 * The user's configured daily-view layout: an ordered list of the modules they
 * want to show. Persisted in localStorage; falls back to the default layout.
 * The CUSTOM module is always pinned to the bottom.
 */
export function normalizeModuleLayout(layout: ModuleKey[]): ModuleKey[] {
  const withoutCustom = layout.filter((k) => k !== "CUSTOM")
  return layout.includes("CUSTOM") ? [...withoutCustom, "CUSTOM"] : withoutCustom
}

export function getModuleLayout(): ModuleKey[] {
  try {
    const raw = localStorage.getItem(MODULE_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((k) => MODULE_KEYS.some((mk) => mk === k))
        const unique = [...new Set(valid)] as ModuleKey[]
        if (unique.length > 0) return normalizeModuleLayout(unique)
      }
    }
  } catch {
    /* storage unavailable or corrupt */
  }
  return normalizeModuleLayout([...DEFAULT_LAYOUT])
}

export function setModuleLayout(layout: ModuleKey[]): void {
  try {
    localStorage.setItem(MODULE_STORAGE_KEY, JSON.stringify(normalizeModuleLayout(layout)))
  } catch {
    /* storage unavailable */
  }
}

/** Toggle a module's presence in the layout, keeping the existing order. */
export function toggleModuleInLayout(
  layout: ModuleKey[],
  key: ModuleKey
): ModuleKey[] {
  if (layout.includes(key)) {
    return layout.filter((k) => k !== key)
  }
  // Append newly-enabled modules at the end.
  return [...layout, key]
}

/** Move a module up or down within the layout. */
export function moveModuleInLayout(
  layout: ModuleKey[],
  key: ModuleKey,
  direction: -1 | 1
): ModuleKey[] {
  const index = layout.indexOf(key)
  const target = index + direction
  if (index < 0 || target < 0 || target >= layout.length) return layout
  const next = [...layout]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
