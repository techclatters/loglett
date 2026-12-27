import { beforeEach, describe, expect, it, vi } from "vitest"

import { DEFAULT_LAYOUT, type ModuleKey } from "~constants/trackers"
import {
  getModuleLayout,
  moveModuleInLayout,
  normalizeModuleLayout,
  setModuleLayout,
  toggleModuleInLayout
} from "~lib/modules"

beforeEach(() => localStorage.clear())

describe("getModuleLayout", () => {
  it("returns the default layout when nothing is saved", () => {
    expect(getModuleLayout()).toEqual(DEFAULT_LAYOUT)
  })

  it("returns a saved layout", () => {
    setModuleLayout(["MOOD", "JOURNAL"] as ModuleKey[])
    expect(getModuleLayout()).toEqual(["MOOD", "JOURNAL"])
  })

  it("filters invalid keys and dedupes", () => {
    localStorage.setItem(
      "loglett.modules",
      JSON.stringify(["MOOD", "BOGUS", "MOOD", "ALBUM"])
    )
    expect(getModuleLayout()).toEqual(["MOOD", "ALBUM"])
  })

  it("falls back to the default on corrupt storage", () => {
    localStorage.setItem("loglett.modules", "not json")
    expect(getModuleLayout()).toEqual(DEFAULT_LAYOUT)
  })
})

describe("toggleModuleInLayout", () => {
  it("removes an enabled module", () => {
    expect(
      toggleModuleInLayout(["JOURNAL", "MOOD"] as ModuleKey[], "MOOD")
    ).toEqual(["JOURNAL"])
  })

  it("appends a disabled module", () => {
    expect(toggleModuleInLayout(["JOURNAL"] as ModuleKey[], "MOOD")).toEqual([
      "JOURNAL",
      "MOOD"
    ])
  })
})

describe("moveModuleInLayout", () => {
  const layout = ["JOURNAL", "MOOD", "WORK"] as ModuleKey[]

  it("moves a module up", () => {
    expect(moveModuleInLayout(layout, "MOOD", -1)).toEqual([
      "MOOD",
      "JOURNAL",
      "WORK"
    ])
  })

  it("moves a module down", () => {
    expect(moveModuleInLayout(layout, "MOOD", 1)).toEqual([
      "JOURNAL",
      "WORK",
      "MOOD"
    ])
  })

  it("does nothing at the boundaries", () => {
    expect(moveModuleInLayout(layout, "JOURNAL", -1)).toEqual(layout)
    expect(moveModuleInLayout(layout, "WORK", 1)).toEqual(layout)
  })
})

describe("normalizeModuleLayout", () => {
  it("pins CUSTOM to the bottom", () => {
    expect(
      normalizeModuleLayout(["CUSTOM", "JOURNAL", "MOOD"] as ModuleKey[])
    ).toEqual(["JOURNAL", "MOOD", "CUSTOM"])
  })

  it("keeps a layout without CUSTOM unchanged", () => {
    expect(normalizeModuleLayout(["JOURNAL", "MOOD"] as ModuleKey[])).toEqual([
      "JOURNAL",
      "MOOD"
    ])
  })
})

describe("storage failures", () => {
  it("falls back to the default when reading storage throws", () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied")
      })
    try {
      expect(getModuleLayout()).toEqual(DEFAULT_LAYOUT)
    } finally {
      spy.mockRestore()
    }
  })

  it("does not throw when writing storage fails", () => {
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("denied")
      })
    try {
      expect(() => setModuleLayout(DEFAULT_LAYOUT)).not.toThrow()
    } finally {
      spy.mockRestore()
    }
  })
})
