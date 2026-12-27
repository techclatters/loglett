import { Card } from "~components/ui/Card"
import { useEntriesInRange } from "~db/hooks"
import { buildDaySnapshots } from "~lib/aggregation"
import { cn } from "~lib/cn"
import { moodEmoji } from "~lib/mood"
import { getProfileName } from "~lib/profile"
import { formatDurationMs } from "~lib/workMath"
import { formatMonthLabel, toDateId, todayId } from "~lib/time"
import { useAppStore } from "~store/useAppStore"

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

/** Home: the current month's calendar with a brief snapshot of each day. */
export function HomeView() {
  const calendarMonth = useAppStore((s) => s.calendarMonth)
  const setCalendarMonth = useAppStore((s) => s.setCalendarMonth)
  const setSelectedDateId = useAppStore((s) => s.setSelectedDateId)
  const setView = useAppStore((s) => s.setView)

  const [year, month] = calendarMonth.split("-").map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstId = `${year}-${String(month).padStart(2, "0")}-01`
  const lastId = `${year}-${String(month).padStart(2, "0")}-${String(
    daysInMonth
  ).padStart(2, "0")}`

  const entries = useEntriesInRange(firstId, lastId)
  const snapshots = buildDaySnapshots(entries)
  const today = todayId()

  const totalEntries = entries.length
  const activeDays = Object.keys(snapshots).length
  const totalWorkMs = Object.values(snapshots).reduce(
    (sum, s) => sum + s.workMs,
    0
  )

  const leading = new Date(year, month - 1, 1).getDay()
  const cells = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ]

  const changeMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    setCalendarMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="font-handwriting text-4xl font-bold text-accent">
            Loglett
          </h1>
          <p className="text-sm text-muted">
            {getProfileName()
              ? `${getProfileName()}'s junk book at a glance.`
              : "Your junk book at a glance."}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
            className="rounded-lg px-2 py-1 text-muted hover:bg-surface2 hover:text-ink">
            ‹
          </button>
          <span className="text-sm font-bold">{formatMonthLabel(year, month - 1)}</span>
          <button
            onClick={() => changeMonth(1)}
            aria-label="Next month"
            className="rounded-lg px-2 py-1 text-muted hover:bg-surface2 hover:text-ink">
            ›
          </button>
        </div>
      </header>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <Stat label="Entries" value={String(totalEntries)} />
        <Stat label="Active days" value={String(activeDays)} />
        <Stat label="Work time" value={formatDurationMs(totalWorkMs)} />
      </div>

      <Card tape className="p-4">
        <div className="mb-2 grid grid-cols-7 text-center">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-[10px] font-bold text-muted">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <span key={`pad-${i}`} />
            const id = `${year}-${String(month).padStart(2, "0")}-${String(
              day
            ).padStart(2, "0")}`
            const snap = snapshots[id]
            const isToday = id === today
            return (
              <button
                key={id}
                data-testid={`home-day-${id}`}
                onClick={() => {
                  setSelectedDateId(id)
                  setView("daily")
                }}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center rounded-lg transition-colors",
                  isToday
                    ? "ring-1 ring-accent"
                    : "hover:bg-surface2"
                )}>
                <span className="text-xs font-bold">{day}</span>
                <span className="emoji-ink text-xl leading-none" aria-hidden>
                  {snap?.mood ? moodEmoji(snap.mood) : "·"}
                </span>
                {snap && snap.count > 0 && (
                  <span className="absolute bottom-1 right-1.5 rounded-full bg-sagesoft px-1.5 text-[10px] font-bold text-sage">
                    {snap.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      <p className="mt-4 text-center text-xs text-muted">
        Tap a day to open it · {toDateId(new Date())}
      </p>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4 text-center">
      <div className="text-xs font-bold uppercase tracking-wide text-muted">
        {label}
      </div>
      <div className="mt-1 text-xl font-bold tabular-nums">{value}</div>
    </Card>
  )
}
