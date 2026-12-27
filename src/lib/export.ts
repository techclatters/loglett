import html2canvas from "html2canvas"
import { jsPDF } from "jspdf"

import { ACCENT, SAGE } from "~constants/colors"
import type { TrackerEntry } from "~db/types"
import { moodEmoji } from "~lib/mood"
import { formatClock } from "~lib/time"
import { computeNetWorkMs, formatDurationMs } from "~lib/workMath"

export type ExportTheme = "light" | "dark"

/**
 * Export pipeline. PDF via html2canvas + jspdf (physical-ready, keeps the
 * notebook aesthetic), a self-contained HTML export, and a plain-text builder
 * that serves as the seam for future OAuth integrations (Google Docs).
 * PDF/HTML accept an explicit light/dark theme so each export is consistent.
 */

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve())
    } else {
      setTimeout(resolve, 16)
    }
  })
}

export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
  theme?: ExportTheme
): Promise<void> {
  const root = document.documentElement
  const hadDark = root.classList.contains("dark")

  if (theme) {
    root.classList.toggle("dark", theme === "dark")
    await nextFrame()
    await nextFrame()
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: getComputedStyle(document.body).backgroundColor
    })

    const img = canvas.toDataURL("image/png")
    const pdf = new jsPDF("p", "pt", "a4")
    const pageW = pdf.internal.pageSize.getWidth()
    const pageH = pdf.internal.pageSize.getHeight()
    const imgW = pageW
    const imgH = (canvas.height * pageW) / canvas.width

    let heightLeft = imgH
    let position = 0
    pdf.addImage(img, "PNG", 0, position, imgW, imgH)
    heightLeft -= pageH

    while (heightLeft > 0) {
      position -= pageH
      pdf.addPage()
      pdf.addImage(img, "PNG", 0, position, imgW, imgH)
      heightLeft -= pageH
    }

    pdf.save(filename)
  } finally {
    if (theme) root.classList.toggle("dark", hadDark)
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Build a readable plain-text/markdown digest of a day (Google Docs ready). */
export function buildDailyText(
  dateId: string,
  entries: TrackerEntry[]
): string {
  const lines: string[] = [`# Loglett — ${dateId}`, ""]

  for (const entry of entries) {
    switch (entry.type) {
      case "JOURNAL":
        lines.push("## Journal", (entry.payload as { text?: string }).text || "—", "")
        break
      case "MOOD": {
        const p = entry.payload as { value: number; tags: string[] }
        lines.push(
          "## Mood",
          `Mood: ${p.value}/5 ${p.tags.length ? `(${p.tags.join(", ")})` : ""}`,
          ""
        )
        break
      }
      case "WORK": {
        const p = entry.payload as {
          startTime: number
          endTime?: number
          breaks: Array<{ start: number; end?: number }>
        }
        lines.push(
          "## Work",
          `${formatClock(p.startTime)} – ${p.endTime ? formatClock(p.endTime) : "now"}`,
          `Net: ${formatDurationMs(
            computeNetWorkMs({
              startTime: p.startTime,
              endTime: p.endTime,
              breaks: p.breaks
            })
          )}`,
          ""
        )
        break
      }
      case "HEALTH": {
        const p = entry.payload as {
          category: string
          durationMin?: number
          intensity?: string
        }
        lines.push(
          "## Health",
          `${p.category} — ${p.durationMin ?? 0} min (${p.intensity ?? "—"})`,
          ""
        )
        break
      }
      case "CUSTOM": {
        const p = entry.payload as { label: string }
        lines.push("## Custom", p.label, "")
        break
      }
      case "PEOPLE": {
        const p = entry.payload as { personIds: string[] }
        lines.push("## People", `${(p.personIds ?? []).length} people`, "")
        break
      }
    }
  }

  return lines.join("\n")
}

const HTML_THEME: Record<ExportTheme, Record<string, string>> = {
  light: {
    bg: "#FBF4E8",
    surface: "#FFFDF8",
    ink: "#3E3629",
    muted: "#8A7D68",
    line: "#E5D7BF",
    accent: ACCENT,
    sage: SAGE
  },
  dark: {
    bg: "#1F1B17",
    surface: "#2A241E",
    ink: "#EAE1D3",
    muted: "#A79B88",
    line: "#40372C",
    accent: "#E88C6D",
    sage: "#8FC0A9"
  }
}

/** Build a self-contained, styled HTML page of a day. */
export function buildDailyHtml(
  dateId: string,
  entries: TrackerEntry[],
  theme: ExportTheme = "light"
): string {
  const sections: string[] = []

  for (const entry of entries) {
    switch (entry.type) {
      case "JOURNAL": {
        const text = escapeHtml(
          (entry.payload as { text?: string }).text || "—"
        )
        sections.push(
          `<section class="block"><h2>📓 Journal</h2><p class="journal">${text}</p></section>`
        )
        break
      }
      case "MOOD": {
        const p = entry.payload as { value: number; tags: string[] }
        const emoji = moodEmoji(p.value)
        sections.push(
          `<section class="block"><h2>🌈 Mood</h2><p><span class="mood">${emoji}</span> ${p.value}/5${
            p.tags.length ? ` · ${p.tags.map(escapeHtml).join(", ")}` : ""
          }</p></section>`
        )
        break
      }
      case "WORK": {
        const p = entry.payload as {
          startTime: number
          endTime?: number
          breaks: Array<{ start: number; end?: number }>
        }
        const net = formatDurationMs(
          computeNetWorkMs({
            startTime: p.startTime,
            endTime: p.endTime,
            breaks: p.breaks
          })
        )
        sections.push(
          `<section class="block"><h2>⏱️ Work</h2><p>${formatClock(p.startTime)} – ${
            p.endTime ? formatClock(p.endTime) : "now"
          } <span class="badge">${net}</span></p></section>`
        )
        break
      }
      case "HEALTH": {
        const p = entry.payload as {
          category: string
          durationMin?: number
          intensity?: string
        }
        sections.push(
          `<section class="block"><h2>💪 Health</h2><p>${escapeHtml(
            p.category
          )} — ${p.durationMin ?? 0} min (${escapeHtml(p.intensity ?? "—")})</p></section>`
        )
        break
      }
      case "CUSTOM": {
        const p = entry.payload as { label: string }
        sections.push(
          `<section class="block"><h2>✨ Custom</h2><p>${escapeHtml(
            p.label
          )}</p></section>`
        )
        break
      }
      case "PEOPLE": {
        const p = entry.payload as { personIds: string[] }
        sections.push(
          `<section class="block"><h2>👥 People</h2><p>${(p.personIds ?? []).length} people</p></section>`
        )
        break
      }
    }
  }

  const c = HTML_THEME[theme]

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Loglett — ${escapeHtml(dateId)}</title>
<style>
  :root { --bg:${c.bg}; --surface:${c.surface}; --ink:${c.ink}; --muted:${c.muted}; --line:${c.line}; --accent:${c.accent}; --sage:${c.sage}; }
  * { box-sizing: border-box; }
  body { margin:0; background: var(--bg); color: var(--ink); font-family: ui-sans-serif, system-ui, sans-serif; }
  .page { max-width: 640px; margin: 0 auto; padding: 40px 24px; }
  h1 { font-family: "Caveat", "Segoe Print", "Comic Sans MS", cursive; font-size: 2.4rem; margin: 0 0 24px; color: var(--accent); }
  .block { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 20px; margin: 0 0 16px; box-shadow: 0 2px 8px rgba(0,0,0,.05); }
  h2 { margin: 0 0 8px; font-size: .8rem; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
  p { margin: 0; line-height: 1.6; }
  .journal { font-family: "Caveat", "Segoe Print", "Comic Sans MS", cursive; font-size: 1.4rem; line-height: 1.7; white-space: pre-wrap; }
  .mood { font-size: 1.6rem; }
  .badge { background: rgba(129,178,154,.2); color: var(--sage); font-weight: 700; padding: 1px 8px; border-radius: 999px; }
</style>
</head>
<body>
  <div class="page">
    <h1>📔 ${escapeHtml(dateId)}</h1>
    ${sections.join("\n    ") || '<p style="color:var(--muted)">No entries for this day.</p>'}
  </div>
</body>
</html>`
}

function downloadFile(
  filename: string,
  content: string,
  type: string
): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadText(filename: string, text: string): void {
  downloadFile(filename, text, "text/markdown;charset=utf-8")
}

export function downloadHtml(filename: string, html: string): void {
  downloadFile(filename, html, "text/html;charset=utf-8")
}

export function downloadJson(filename: string, json: string): void {
  downloadFile(filename, json, "application/json;charset=utf-8")
}
