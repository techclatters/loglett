import { beforeEach, describe, expect, it, vi } from "vitest"

import { getProfileName, setProfileName } from "~lib/profile"

beforeEach(() => localStorage.clear())

describe("profile", () => {
  it("defaults to an empty name", () => {
    expect(getProfileName()).toBe("")
  })

  it("stores and returns a trimmed name", () => {
    setProfileName("  Scarlett  ")
    expect(getProfileName()).toBe("Scarlett")
  })

  it("overwrites the previous name", () => {
    setProfileName("A")
    setProfileName("B")
    expect(getProfileName()).toBe("B")
  })
})

describe("storage failures", () => {
  it("falls back to empty when reading storage throws", () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied")
      })
    try {
      expect(getProfileName()).toBe("")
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
      expect(() => setProfileName("x")).not.toThrow()
    } finally {
      spy.mockRestore()
    }
  })
})
