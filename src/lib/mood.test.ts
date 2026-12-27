import { describe, expect, it } from "vitest"

import { formatMood, moodEmoji, UNSET_MOOD_EMOJI } from "~lib/mood"

describe("moodEmoji", () => {
  it("returns the thinking emoji when unset", () => {
    expect(moodEmoji(0)).toBe("🤔")
    expect(moodEmoji(NaN)).toBe("🤔")
  })

  it("maps integers to their emoji", () => {
    expect(moodEmoji(1)).toBe("😞")
    expect(moodEmoji(3)).toBe("😐")
    expect(moodEmoji(5)).toBe("😄")
  })

  it("rounds decimals to the nearest integer emoji", () => {
    expect(moodEmoji(4.7)).toBe("😄") // → 5
    expect(moodEmoji(3.6)).toBe("🙂") // → 4
    expect(moodEmoji(3.4)).toBe("😐") // → 3
  })

  it("clamps out-of-range values before rounding", () => {
    expect(moodEmoji(9)).toBe("😄")
    expect(moodEmoji(-1)).toBe("😞")
  })
})

describe("formatMood", () => {
  it("strips trailing zeros", () => {
    expect(formatMood(3)).toBe("3")
    expect(formatMood(4.7)).toBe("4.7")
    expect(formatMood(3.6)).toBe("3.6")
  })
})

describe("UNSET_MOOD_EMOJI", () => {
  it("is the thinking face", () => {
    expect(UNSET_MOOD_EMOJI).toBe("🤔")
  })
})
