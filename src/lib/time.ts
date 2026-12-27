/**
 * Time utilities. All functions operate in the **system local timezone**,
 * matching the spec's requirement of a timezone-aware calendar defaulting to
 * the local timezone. Implemented with native `Date` + `Intl` (no heavy
 * date library) so the bundle stays small and bundler-proof.
 */

/** `Date` → `YYYY-MM-DD` in local time. */
export function toDateId(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/** `YYYY-MM-DD` → local-midnight `Date`. */
export function fromDateId(dateId: string): Date {
  const [y, m, d] = dateId.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** `YYYY-MM-DD` → local-midnight unix timestamp (ms). */
export function dateIdToTimestamp(dateId: string): number {
  return fromDateId(dateId).getTime()
}

/** Today's `YYYY-MM-DD` id. */
export function todayId(now: Date = new Date()): string {
  return toDateId(now)
}

/** A Date shifted by `n` days. */
export function shiftDateId(dateId: string, n: number): string {
  const d = fromDateId(dateId)
  d.setDate(d.getDate() + n)
  return toDateId(d)
}

/** First day of the week (Sunday) as `YYYY-MM-DD`. */
export function startOfWeekId(dateId: string): string {
  const d = fromDateId(dateId)
  d.setDate(d.getDate() - d.getDay())
  return toDateId(d)
}

/** First day of the month as `YYYY-MM-DD`. */
export function startOfMonthId(dateId: string): string {
  const d = fromDateId(dateId)
  d.setDate(1)
  return toDateId(d)
}

/** First day of the year as `YYYY-MM-DD`. */
export function startOfYearId(dateId: string): string {
  const d = fromDateId(dateId)
  d.setMonth(0, 1)
  return toDateId(d)
}

/** Inclusive list of date ids between two ids. */
export function eachDateId(startId: string, endId: string): string[] {
  const start = fromDateId(startId).getTime()
  const end = fromDateId(endId).getTime()
  const result: string[] = []
  if (end < start) return result

  const cursor = new Date(start)
  for (let i = 0; i < 366; i++) {
    if (cursor.getTime() > end) break
    result.push(toDateId(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return result
}

/**
 * A stable 6-week (42-day) grid of `Date`s covering the given month, starting
 * on the Sunday of the week containing the 1st.
 */
export function getCalendarDays(year: number, monthIndex: number): Date[] {
  const first = new Date(year, monthIndex, 1)
  const gridStart = new Date(first)
  gridStart.setDate(first.getDate() - first.getDay())
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    return d
  })
}

/** Human-friendly day label, e.g. "Saturday, October 11". */
export function formatDateLabel(dateId: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).format(fromDateId(dateId))
}

/** Short month label, e.g. "October 2026". */
export function formatMonthLabel(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric"
  }).format(new Date(year, monthIndex, 1))
}

/** Short weekday, e.g. "Sat". */
export function weekdayShort(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date)
}

/** Clock time for display, e.g. "9:05 AM". */
export function formatClock(timestamp: number): string {
  const d = new Date(timestamp)
  const h = d.getHours()
  const m = d.getMinutes()
  const ampm = h >= 12 ? "PM" : "AM"
  const hour12 = h % 12 || 12
  return `${hour12}:${String(m).padStart(2, "0")} ${ampm}`
}

/** Whether two date ids belong to the same month. */
export function isSameMonthId(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}
