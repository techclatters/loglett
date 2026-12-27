/**
 * One-time data migrations for IndexedDB records. Kept as pure functions so
 * they are unit-testable independently of Dexie's upgrade machinery.
 */

/**
 * v4: rename `themeConfig.stickers` → `decorations`, and drop the now-unused
 * `layout` / `background` fields (the daily-view layout became a global setting).
 */
export function migrateLegacyThemeConfig(
  themeConfig: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!themeConfig) return themeConfig

  const next: Record<string, unknown> = { ...themeConfig }
  if (Array.isArray(next.stickers)) {
    next.decorations = next.stickers
    delete next.stickers
  }
  delete next.layout
  delete next.background
  return next
}
