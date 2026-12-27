import { beforeEach, describe, expect, it, vi } from "vitest"

import { isWelcomeSeen, markWelcomeSeen } from "~lib/welcome"

beforeEach(() => localStorage.clear())

describe("welcome", () => {
  it("reports unseen by default", () => {
    expect(isWelcomeSeen()).toBe(false)
  })

  it("reports seen after marking", () => {
    markWelcomeSeen()
    expect(isWelcomeSeen()).toBe(true)
  })
})

describe("storage failures", () => {
  it("treats a failing read as already seen (never blocks the app)", () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied")
      })
    try {
      expect(isWelcomeSeen()).toBe(true)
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
      expect(() => markWelcomeSeen()).not.toThrow()
    } finally {
      spy.mockRestore()
    }
  })
})
