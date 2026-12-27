import { describe, expect, it } from "vitest"

import { migrateLegacyThemeConfig } from "~db/migration"

describe("migrateLegacyThemeConfig", () => {
  it("renames stickers → decorations and drops dead fields", () => {
    const result = migrateLegacyThemeConfig({
      layout: ["JOURNAL"],
      stickers: [{ id: "s1", kind: "emoji" }],
      background: "dotted"
    })
    expect(result).toEqual({
      decorations: [{ id: "s1", kind: "emoji" }]
    })
  })

  it("preserves decorations that already use the new shape", () => {
    const result = migrateLegacyThemeConfig({
      decorations: [{ id: "s1", kind: "photo" }]
    })
    expect(result).toEqual({ decorations: [{ id: "s1", kind: "photo" }] })
  })

  it("returns undefined for a missing themeConfig", () => {
    expect(migrateLegacyThemeConfig(undefined)).toBeUndefined()
  })
})
