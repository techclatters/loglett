import { describe, expect, it } from "vitest"

import {
  CONFLICT_END,
  CONFLICT_MID,
  CONFLICT_START,
  threeWayMerge
} from "~lib/merge"

describe("threeWayMerge", () => {
  it("returns the base when nothing changed", () => {
    const r = threeWayMerge("a\nb", "a\nb", "a\nb")
    expect(r.text).toBe("a\nb")
    expect(r.conflicted).toBe(false)
  })

  it("combines edits to different lines cleanly", () => {
    const r = threeWayMerge("a\nb\nc\nd", "a\nB\nc\nd", "a\nb\nc\nD")
    expect(r.text).toBe("a\nB\nc\nD")
    expect(r.conflicted).toBe(false)
  })

  it("takes mine when theirs is unchanged", () => {
    const r = threeWayMerge("a\nb", "a\nB", "a\nb")
    expect(r.text).toBe("a\nB")
    expect(r.conflicted).toBe(false)
  })

  it("takes theirs when mine is unchanged", () => {
    const r = threeWayMerge("a\nb", "a\nb", "a\nB")
    expect(r.text).toBe("a\nB")
    expect(r.conflicted).toBe(false)
  })

  it("keeps a single copy when both make the same change", () => {
    const r = threeWayMerge("a\nb", "a\nB", "a\nB")
    expect(r.text).toBe("a\nB")
    expect(r.conflicted).toBe(false)
  })

  it("merges a prepend and an append cleanly", () => {
    const r = threeWayMerge("b", "a\nb", "b\nc")
    expect(r.text).toBe("a\nb\nc")
    expect(r.conflicted).toBe(false)
  })

  it("marks overlapping changes as a conflict", () => {
    const r = threeWayMerge("a\nb", "a\nmine", "a\ntheirs")
    expect(r.conflicted).toBe(true)
    expect(r.text).toContain(CONFLICT_START)
    expect(r.text).toContain(CONFLICT_MID)
    expect(r.text).toContain(CONFLICT_END)
    expect(r.text).toContain("mine")
    expect(r.text).toContain("theirs")
  })

  it("preserves both versions inside conflict markers", () => {
    const r = threeWayMerge("", "my text", "their text")
    expect(r.conflicted).toBe(true)
    expect(r.text).toContain("my text")
    expect(r.text).toContain("their text")
  })
})
