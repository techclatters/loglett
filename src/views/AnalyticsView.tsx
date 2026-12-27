import { useLiveQuery } from "dexie-react-hooks"
import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"

import { Card } from "~components/ui/Card"
import { ACCENT, AMBER, GOLD, MAUVE, SAGE, STEEL } from "~constants/colors"
import { getActiveDateIds, getEntriesByTypeInRange } from "~db/crud"
import { useCustomTrackers, useLocations, usePeople } from "~db/hooks"
import {
  aggregateCustomSeries,
  aggregateHealth,
  aggregateJournal,
  aggregateLocations,
  aggregateMood,
  aggregatePeople,
  aggregateWork,
  computeStreak
} from "~lib/aggregation"
import { moodEmoji } from "~lib/mood"
import {
  startOfMonthId,
  startOfWeekId,
  startOfYearId,
  todayId
} from "~lib/time"
import { formatDurationMs } from "~lib/workMath"
import { cn } from "~lib/cn"

type RangeKey = "WTD" | "MTD" | "YTD" | "ALL"

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: "WTD", label: "This Week" },
  { key: "MTD", label: "This Month" },
  { key: "YTD", label: "This Year" },
  { key: "ALL", label: "All Time" }
]

const EMPTY_ENTRIES: never[] = []

function rangeFor(key: RangeKey): { from: string; to: string } {
  const today = todayId()
  switch (key) {
    case "WTD":
      return { from: startOfWeekId(today), to: today }
    case "MTD":
      return { from: startOfMonthId(today), to: today }
    case "YTD":
      return { from: startOfYearId(today), to: today }
    case "ALL":
      return { from: "0001-01-01", to: today }
  }
}

interface BarDatum {
  name: string
  value: number
}
interface LineDatum {
  name: string
  value: number
}

/** Time-series analytics dashboard (WTD / MTD / YTD / All-Time). */
export function AnalyticsView() {
  const [range, setRange] = useState<RangeKey>("MTD")
  const { from, to } = rangeFor(range)

  const journalEntries =
    useLiveQuery(() => getEntriesByTypeInRange("JOURNAL", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const workEntries =
    useLiveQuery(() => getEntriesByTypeInRange("WORK", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const moodEntries =
    useLiveQuery(() => getEntriesByTypeInRange("MOOD", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const healthEntries =
    useLiveQuery(() => getEntriesByTypeInRange("HEALTH", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const customEntries =
    useLiveQuery(() => getEntriesByTypeInRange("CUSTOM", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const peopleEntries =
    useLiveQuery(() => getEntriesByTypeInRange("PEOPLE", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const locationsEntries =
    useLiveQuery(() => getEntriesByTypeInRange("LOCATIONS", from, to), [from, to]) ??
    EMPTY_ENTRIES
  const activeIds =
    useLiveQuery(() => getActiveDateIds(from, to), [from, to]) ?? EMPTY_ENTRIES
  const people = usePeople()
  const locations = useLocations()
  const customTrackers = useCustomTrackers()

  const work = useMemo(() => aggregateWork(workEntries), [workEntries])
  const mood = useMemo(() => aggregateMood(moodEntries), [moodEntries])
  const health = useMemo(() => aggregateHealth(healthEntries), [healthEntries])
  const customSeries = useMemo(
    () => aggregateCustomSeries(customEntries, customTrackers),
    [customEntries, customTrackers]
  )
  const journal = useMemo(
    () => aggregateJournal(journalEntries),
    [journalEntries]
  )
  const peopleStats = useMemo(
    () =>
      aggregatePeople(
        peopleEntries,
        Object.fromEntries(people.map((p) => [p.id, p.name]))
      ),
    [peopleEntries, people]
  )
  const locationStats = useMemo(
    () =>
      aggregateLocations(
        locationsEntries,
        Object.fromEntries(locations.map((l) => [l.id, l.name]))
      ),
    [locationsEntries, locations]
  )
  const streak = useMemo(
    () => computeStreak(activeIds, to),
    [activeIds, to]
  )

  const barSections: Array<{ key: string; icon: string; title: string; color: string; data: BarDatum[] }> = []
  if (work.byDay.length) {
    barSections.push({
      key: "work",
      icon: "⏱️",
      title: "Work hours per day",
      color: ACCENT,
      data: work.byDay.map((d) => ({
        name: d.dateId.slice(5),
        value: Number((d.ms / 3_600_000).toFixed(2))
      }))
    })
  }
  if (Object.keys(health.byCategory).length) {
    barSections.push({
      key: "health",
      icon: "💪",
      title: "Health by category",
      color: SAGE,
      data: Object.entries(health.byCategory).map(([cat, v]) => ({
        name: cat,
        value: v.totalMin
      }))
    })
  }
  if (peopleStats.length) {
    barSections.push({
      key: "people",
      icon: "👥",
      title: "Who you spent time with",
      color: STEEL,
      data: peopleStats.map((c) => ({ name: c.name, value: c.count }))
    })
  }
  if (locationStats.length) {
    barSections.push({
      key: "locations",
      icon: "📍",
      title: "Where you went",
      color: AMBER,
      data: locationStats.map((c) => ({ name: c.name, value: c.count }))
    })
  }

  const lineSections: Array<{ key: string; icon: string; title: string; color: string; data: LineDatum[]; domain: [number, number] }> = []
  if (mood.byDay.length) {
    lineSections.push({
      key: "mood",
      icon: "🌈",
      title: "Mood trend",
      color: MAUVE,
      data: mood.byDay.map((d) => ({ name: d.dateId.slice(5), value: d.value })),
      domain: [1, 5]
    })
  }

  const totalEntries =
    journal.count +
    work.sessions +
    mood.count +
    health.sessions +
    customEntries.length +
    peopleEntries.length +
    locationsEntries.length

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-handwriting text-3xl font-bold">Analytics</h1>
        <div className="flex gap-1 rounded-lg border border-line bg-surface p-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-semibold transition-colors",
                range === r.key
                  ? "bg-accent text-white"
                  : "text-muted hover:text-ink"
              )}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Work" value={formatDurationMs(work.totalMs)} sub={`${work.sessions} sessions · ${work.activeDays} days`} />
        <Stat
          label="Avg mood"
          value={mood.avg ? `${mood.avg.toFixed(1)} ${moodEmoji(mood.avg)}` : "—"}
          sub={`${mood.count} entries`}
        />
        <Stat label="Health" value={`${health.totalMinutes}m`} sub={`${health.sessions} sessions`} />
        <Stat label="Streak" value={`${streak}d`} sub={`${totalEntries} total entries`} />
      </div>

      {totalEntries === 0 ? (
        <Card className="p-10 text-center text-sm text-muted">
          No entries in this range yet — log a day to see analytics here.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {journal.count > 0 && (
            <StatCard
              icon="📓"
              title="Journal"
              value={`${journal.count} entries`}
              sub={`${journal.totalChars.toLocaleString()} characters written`}
            />
          )}

          {lineSections.map((s) => (
            <Card key={s.key} className="p-4">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
                {s.icon} {s.title}
              </h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={s.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={s.domain} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke={s.color} strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ))}

          {barSections.map((s) => (
            <Card key={s.key} className="p-4">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
                {s.icon} {s.title}
              </h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={s.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" fill={s.color} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ))}

          {customSeries.map((s) => (
            <Card key={`${s.trackerId}-${s.fieldName}`} className="p-4">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
                ✨ {s.trackerName} · {s.fieldName}
                {s.unit ? ` (${s.unit})` : ""}
              </h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={s.points.map((p) => ({
                      name: p.dateId.slice(5),
                      value: p.value
                    }))}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(128,128,128,0.2)"
                    />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={GOLD}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs font-bold uppercase tracking-wide text-muted">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-muted">{sub}</div>
    </Card>
  )
}

function StatCard({
  icon,
  title,
  value,
  sub
}: {
  icon: string
  title: string
  value: string
  sub: string
}) {
  return (
    <Card className="p-4">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">
        {icon} {title}
      </h2>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-muted">{sub}</div>
    </Card>
  )
}
