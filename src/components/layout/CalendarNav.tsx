import { useLiveQuery } from "dexie-react-hooks"

import { getActiveDateIds } from "~db/crud"
import { cn } from "~lib/cn"
import {
  formatMonthLabel,
  getCalendarDays,
  toDateId,
  todayId,
  weekdayShort
} from "~lib/time"
import { useAppStore } from "~store/useAppStore"

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

/** Timezone-aware calendar navigation with activity dots. */
export function CalendarNav() {
  const calendarMonth = useAppStore((s) => s.calendarMonth)
  const selectedDateId = useAppStore((s) => s.selectedDateId)
  const setCalendarMonth = useAppStore((s) => s.setCalendarMonth)
  const setSelectedDateId = useAppStore((s) => s.setSelectedDateId)
  const setView = useAppStore((s) => s.setView)

  const [year, monthIndex] = calendarMonth.split("-").map(Number)
  const days = getCalendarDays(year, monthIndex - 1)
  const today = todayId()

  const firstId = toDateId(days[0])
  const lastId = toDateId(days[days.length - 1])
  const activeIds =
    useLiveQuery(() => getActiveDateIds(firstId, lastId), [firstId, lastId]) ??
    []
  const activeSet = new Set(activeIds)

  const changeMonth = (delta: number) => {
    const d = new Date(year, monthIndex - 1 + delta, 1)
    setCalendarMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    )
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <button
          onClick={() => changeMonth(-1)}
          aria-label="Previous month"
          className="rounded-md px-1.5 py-0.5 text-muted hover:bg-surface2 hover:text-ink">
          ‹
        </button>
        <span className="text-sm font-bold">{formatMonthLabel(year, monthIndex - 1)}</span>
        <button
          onClick={() => changeMonth(1)}
          aria-label="Next month"
          className="rounded-md px-1.5 py-0.5 text-muted hover:bg-surface2 hover:text-ink">
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="text-[10px] font-bold text-muted">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const id = toDateId(d)
          const inMonth = d.getMonth() === monthIndex - 1
          const isSelected = id === selectedDateId
          const isToday = id === today
          return (
            <button
              key={id}
              onClick={() => {
                setSelectedDateId(id)
                setView("daily")
              }}
              aria-label={weekdayShort(d)}
              className={cn(
                "relative flex h-8 items-center justify-center rounded-lg text-sm font-semibold transition-colors",
                !inMonth && "text-muted/40",
                inMonth && !isSelected && "text-ink hover:bg-surface2",
                isToday && !isSelected && "ring-1 ring-accent",
                isSelected && "bg-accent text-white shadow-sm"
              )}>
              {d.getDate()}
              {activeSet.has(id) && !isSelected && (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-sage" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
