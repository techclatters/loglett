import { beforeEach, describe, expect, it, vi } from "vitest"

import { applyTheme, getStoredTheme, storeTheme } from "~theme/theme"

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove("dark")
  delete document.documentElement.dataset.theme
})

describe("getStoredTheme", () => {
  it("defaults to system when nothing is stored", () => {
    expect(getStoredTheme()).toBe("system")
  })

  it("returns a valid stored preference", () => {
    localStorage.setItem("loglett.theme", "dark")
    expect(getStoredTheme()).toBe("dark")
  })

  it("ignores an invalid stored value", () => {
    localStorage.setItem("loglett.theme", "neon")
    expect(getStoredTheme()).toBe("system")
  })
})

describe("storeTheme", () => {
  it("persists the preference to localStorage", () => {
    storeTheme("light")
    expect(localStorage.getItem("loglett.theme")).toBe("light")
  })
})

describe("storage failures", () => {
  it("falls back to system when reading storage throws", () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied")
      })
    try {
      expect(getStoredTheme()).toBe("system")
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
      expect(() => storeTheme("dark")).not.toThrow()
    } finally {
      spy.mockRestore()
    }
  })
})

describe("applyTheme", () => {
  it("applies the dark class and data attribute", () => {
    applyTheme("dark")
    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(document.documentElement.dataset.theme).toBe("dark")
  })

  it("removes the dark class for light mode", () => {
    applyTheme("dark")
    applyTheme("light")
    expect(document.documentElement.classList.contains("dark")).toBe(false)
    expect(document.documentElement.dataset.theme).toBe("light")
  })
})
