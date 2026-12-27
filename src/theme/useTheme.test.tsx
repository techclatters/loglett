import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useTheme } from "~theme/useTheme"

function stubMatchMedia(matches: boolean) {
  const mql = {
    media: "(prefers-color-scheme: dark)",
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
    onchange: null
  }
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue(mql))
  return mql
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove("dark")
  delete document.documentElement.dataset.theme
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("useTheme", () => {
  it("defaults to system and resolves a light system preference", () => {
    stubMatchMedia(false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.pref).toBe("system")
    expect(result.current.resolved).toBe("light")
  })

  it("resolves a dark system preference", () => {
    stubMatchMedia(true)
    const { result } = renderHook(() => useTheme())
    expect(result.current.resolved).toBe("dark")
  })

  it("sets, applies, and persists an explicit preference", () => {
    stubMatchMedia(false)
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setPref("dark"))

    expect(result.current.pref).toBe("dark")
    expect(result.current.resolved).toBe("dark")
    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(localStorage.getItem("loglett.theme")).toBe("dark")
  })

  it("reacts to system preference changes while in system mode", () => {
    const mql = stubMatchMedia(false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.resolved).toBe("light")

    const handler = mql.addEventListener.mock.calls[0][1] as (e: {
      matches: boolean
    }) => void
    act(() => handler({ matches: true }))
    expect(result.current.resolved).toBe("dark")
  })
})
