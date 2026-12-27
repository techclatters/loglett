import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  canvasHeight: 200,
  addImage: vi.fn(),
  addPage: vi.fn(),
  save: vi.fn()
}))

vi.mock("html2canvas", () => ({
  default: vi.fn(async () => ({
    width: 100,
    height: mocks.canvasHeight,
    toDataURL: () => "data:image/png;base64,xyz"
  }))
}))

vi.mock("jspdf", () => ({
  jsPDF: vi.fn(() => ({
    internal: { pageSize: { getWidth: () => 595, getHeight: () => 842 } },
    addImage: mocks.addImage,
    addPage: mocks.addPage,
    save: mocks.save
  }))
}))

import html2canvas from "html2canvas"
import { jsPDF } from "jspdf"
import type { TrackerEntry } from "~db/types"
import {
  buildDailyHtml,
  buildDailyText,
  downloadHtml,
  downloadJson,
  downloadText,
  exportElementToPdf
} from "~lib/export"

function entry(
  id: string,
  type: TrackerEntry["type"],
  payload: TrackerEntry["payload"]
): TrackerEntry {
  return { id, dateId: "2026-01-15", timestamp: 0, type, payload }
}

describe("exportElementToPdf", () => {
  beforeEach(() => {
    mocks.addImage.mockClear()
    mocks.addPage.mockClear()
    mocks.save.mockClear()
  })

  it("renders a tall element across multiple pages", async () => {
    mocks.canvasHeight = 200
    await exportElementToPdf(document.createElement("div"), "day.pdf")
    expect(html2canvas).toHaveBeenCalled()
    expect(jsPDF).toHaveBeenCalled()
    expect(mocks.addImage).toHaveBeenCalled()
    expect(mocks.addPage).toHaveBeenCalled()
    expect(mocks.save).toHaveBeenCalledWith("day.pdf")
  })

  it("renders a short element on a single page", async () => {
    mocks.canvasHeight = 50
    await exportElementToPdf(document.createElement("div"), "short.pdf")
    expect(mocks.addPage).not.toHaveBeenCalled()
    expect(mocks.save).toHaveBeenCalledWith("short.pdf")
  })

  it("applies and restores the requested theme", async () => {
    mocks.canvasHeight = 50
    await exportElementToPdf(document.createElement("div"), "dark.pdf", "dark")
    expect(document.documentElement.classList.contains("dark")).toBe(false)
    expect(mocks.save).toHaveBeenCalledWith("dark.pdf")
  })
})

describe("buildDailyText", () => {
  it("renders a markdown digest for every tracker type", () => {
    const text = buildDailyText("2026-01-15", [
      entry("1", "JOURNAL", { text: "hello diary" }),
      entry("2", "MOOD", { value: 4, tags: ["happy"] }),
      entry("3", "HEALTH", { category: "yoga", durationMin: 30, intensity: "low" }),
      entry("4", "CUSTOM", { trackerId: "t", values: {}, label: "$50" }),
      entry("5", "PEOPLE", { personIds: ["p1"] })
    ])

    expect(text).toContain("# Loglett — 2026-01-15")
    expect(text).toContain("hello diary")
    expect(text).toContain("happy")
    expect(text).toContain("yoga — 30 min")
    expect(text).toContain("$50")
    expect(text).toContain("1 people")
  })

  it("renders open and closed work sessions", () => {
    const text = buildDailyText("2026-01-15", [
      entry("1", "WORK", { startTime: 0, endTime: 3_600_000, breaks: [] }),
      entry("2", "WORK", { startTime: 3_600_000, breaks: [] })
    ])
    expect(text).toContain("Net: 1h")
    expect(text).toContain("now")
  })
})

describe("buildDailyHtml", () => {
  it("produces a self-contained HTML document", () => {
    const html = buildDailyHtml("2026-01-15", [
      entry("1", "JOURNAL", { text: "hi" })
    ])
    expect(html).toContain("<!doctype html>")
    expect(html).toContain("2026-01-15")
    expect(html).toContain("hi")
  })

  it("escapes user text to keep the document safe", () => {
    const html = buildDailyHtml("2026-01-15", [
      entry("1", "JOURNAL", { text: "<script>alert(1)</script>" })
    ])
    expect(html).toContain("&lt;script&gt;")
    expect(html).not.toContain("<script>alert(1)</script>")
  })

  it("shows an empty-state message when there are no entries", () => {
    const html = buildDailyHtml("2026-01-15", [])
    expect(html).toContain("No entries for this day.")
  })

  it("renders mood, work, health, and custom sections", () => {
    const html = buildDailyHtml("2026-01-15", [
      entry("1", "MOOD", { value: 5, tags: ["happy"] }),
      entry("2", "WORK", { startTime: 0, endTime: 3_600_000, breaks: [] }),
      entry("3", "HEALTH", {
        category: "yoga",
        durationMin: 30,
        intensity: "low"
      }),
      entry("4", "CUSTOM", { trackerId: "t", values: {}, label: "3L" }),
      entry("5", "PEOPLE", { personIds: ["p1"] })
    ])
    expect(html).toContain("🌈 Mood")
    expect(html).toContain("⏱️ Work")
    expect(html).toContain("💪 Health")
    expect(html).toContain("✨ Custom")
    expect(html).toContain("👥 People")
  })

  it("renders a dark theme", () => {
    const html = buildDailyHtml("2026-01-15", [], "dark")
    expect(html).toContain("--bg:#1F1B17")
  })
})

describe("downloads", () => {
  const createObjectURL = vi.fn(() => "blob:mock")
  const revokeObjectURL = vi.fn()
  let click: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
      writable: true
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectURL,
      configurable: true,
      writable: true
    })
    createObjectURL.mockClear()
    revokeObjectURL.mockClear()
    click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {})
  })

  afterEach(() => {
    click.mockRestore()
  })

  it("downloadText triggers a markdown download", () => {
    downloadText("x.md", "# hi")
    expect(createObjectURL).toHaveBeenCalled()
    expect(click).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalled()
  })

  it("downloadHtml triggers an HTML download", () => {
    downloadHtml("x.html", "<html></html>")
    expect(click).toHaveBeenCalled()
  })

  it("downloadJson triggers a JSON download", () => {
    downloadJson("x.json", '{"a":1}')
    expect(createObjectURL).toHaveBeenCalled()
    expect(click).toHaveBeenCalled()
  })
})
