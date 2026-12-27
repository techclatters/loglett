import { describe, expect, it } from "vitest"

import { cn } from "~lib/cn"

describe("cn", () => {
  it("joins truthy values with spaces", () => {
    expect(cn("a", "b", "c")).toBe("a b c")
  })

  it("drops falsy values", () => {
    expect(cn("a", false, null, undefined, "", "b")).toBe("a b")
  })

  it("returns an empty string for no arguments", () => {
    expect(cn()).toBe("")
  })
})
