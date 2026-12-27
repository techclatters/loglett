/**
 * Pure work-session math. This module is the most heavily tested part of the
 * codebase (100% coverage required by the spec): it must handle open sessions,
 * open breaks, overlapping breaks and negative spans without error.
 */

export interface WorkMathInput {
  startTime: number
  endTime?: number
  breaks: Array<{ start: number; end?: number }>
  /** Override "now" for deterministic tests. Defaults to Date.now(). */
  now?: number
}

/**
 * Compute net working milliseconds for a session: total elapsed minus all
 * breaks, with breaks clamped to the work window.
 */
export function computeNetWorkMs(input: WorkMathInput): number {
  const now = input.now ?? Date.now()
  const start = input.startTime
  const end = input.endTime ?? now

  if (!Number.isFinite(start) || end <= start) return 0

  const breakMs = input.breaks.reduce((sum, b) => {
    const bStart = b.start
    const bEnd = b.end ?? now
    const s = Math.max(start, bStart)
    const e = Math.min(end, bEnd)
    return e > s ? sum + (e - s) : sum
  }, 0)

  return Math.max(0, end - start - breakMs)
}

/**
 * Format a millisecond duration as a compact human string:
 * `45m`, `2h`, `7h 30m`.
 */
export function formatDurationMs(ms: number): string {
  const totalMin = Math.round(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

/**
 * Format a millisecond duration as `HH:MM` (e.g. `07:30`).
 */
export function toHHMM(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

/**
 * Convert an `HH:MM` string into milliseconds. Returns 0 for empty/`NaN`.
 */
export function hhmmToMs(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => Number(n))
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0
  return (h * 60 + m) * 60000
}
