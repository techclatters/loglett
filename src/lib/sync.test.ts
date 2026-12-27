import { describe, expect, it } from "vitest"

import { detectExternalEdit } from "~lib/sync"

describe("detectExternalEdit", () => {
  it("never flags when not focused (even if the DB diverged)", () => {
    expect(detectExternalEdit("old", false, "mine", "external")).toBe(false)
  })

  it("does not flag when the DB text is unchanged", () => {
    expect(detectExternalEdit("old", true, "mine", "old")).toBe(false)
  })

  it("does not flag when our own save converged", () => {
    // dbText became our local text after our debounced save landed.
    expect(detectExternalEdit("old", true, "mine", "mine")).toBe(false)
  })

  it("flags an external edit that diverges from our in-progress edits", () => {
    expect(detectExternalEdit("old", true, "mine", "external")).toBe(true)
  })

  it("does not flag when we had no local edits worth protecting", () => {
    // localText still equals the last DB text → nothing of ours to lose.
    expect(detectExternalEdit("old", true, "old", "external")).toBe(false)
  })

  it("does not flag when the external text coincidentally matches ours", () => {
    expect(detectExternalEdit("old", true, "shared", "shared")).toBe(false)
  })

  it("flags a multi-edit divergence where both sides changed", () => {
    expect(detectExternalEdit("v1", true, "v2-mine", "v3-other")).toBe(true)
  })
})
