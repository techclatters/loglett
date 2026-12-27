import { useLiveQuery } from "dexie-react-hooks"
import { useCallback, useEffect, useState } from "react"

import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Button } from "~components/ui/Button"
import { IconButton } from "~components/ui/IconButton"
import { Input } from "~components/ui/Input"
import { Modal } from "~components/ui/Modal"
import { newId } from "~db/crud"
import { db } from "~db/db"
import type { WorkBreak, WorkPayload } from "~db/types"
import { dateIdToTimestamp, formatClock } from "~lib/time"
import {
  computeNetWorkMs,
  formatDurationMs,
  hhmmToMs
} from "~lib/workMath"

/** Clock-in/out time tracker with breaks and manual entries. */
export function WorkModule({ dateId }: ModuleProps) {
  const entries =
    useLiveQuery(
      () =>
        db.trackerEntries
          .where("[type+dateId]")
          .equals(["WORK", dateId])
          .sortBy("timestamp"),
      [dateId]
    ) ?? []

  const [now, setNow] = useState(Date.now())
  const [manualOpen, setManualOpen] = useState(false)
  const active = entries.find((e) => !(e.payload as WorkPayload).endTime)
  const activeId = active?.id

  // Tick every second while a session is running so the live timer updates.
  useEffect(() => {
    if (!activeId) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [activeId])

  const updatePayload = useCallback(
    async (id: string, next: WorkPayload) => {
      await db.trackerEntries.update(id, { payload: next })
    },
    []
  )

  const clockIn = async () => {
    await db.trackerEntries.put({
      id: newId(),
      dateId,
      timestamp: Date.now(),
      type: "WORK",
      payload: { startTime: Date.now(), breaks: [] } satisfies WorkPayload
    })
  }

  const clockOut = async () => {
    if (!active) return
    const p = active.payload as WorkPayload
    await updatePayload(active.id, { ...p, endTime: Date.now() })
  }

  const startBreak = async () => {
    if (!active) return
    const p = active.payload as WorkPayload
    const b: WorkBreak = { id: newId(), start: Date.now() }
    await updatePayload(active.id, { ...p, breaks: [...p.breaks, b] })
  }

  const endBreak = async () => {
    if (!active) return
    const p = active.payload as WorkPayload
    const breaks = p.breaks.map((b) => (b.end ? b : { ...b, end: Date.now() }))
    await updatePayload(active.id, { ...p, breaks })
  }

  const removeEntry = (id: string) => void db.trackerEntries.delete(id)

  const totalMs = entries.reduce((sum, e) => {
    const p = e.payload as WorkPayload
    return (
      sum +
      computeNetWorkMs({
        startTime: p.startTime,
        endTime: p.endTime,
        breaks: p.breaks,
        now
      })
    )
  }, 0)

  const onBreak = active
    ? (active.payload as WorkPayload).breaks.some((b) => !b.end)
    : false

  return (
    <ModuleShell
      moduleType="WORK"
      icon="⏱️"
      title="Work & Time"
      actions={
        <Button size="sm" variant="ghost" onClick={() => setManualOpen(true)}>
          + Manual
        </Button>
      }>
      {active ? (
        <div className="mb-3 rounded-lg bg-accentsoft/60 p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">
            {onBreak ? "On break" : "Working"} since {formatClock(
              (active.payload as WorkPayload).startTime
            )}
          </div>
          <div className="my-1 text-2xl font-bold tabular-nums">
            {formatDurationMs(
              computeNetWorkMs({
                startTime: (active.payload as WorkPayload).startTime,
                endTime: now,
                breaks: (active.payload as WorkPayload).breaks,
                now
              })
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={clockOut}
              data-testid="work-clock-out">
              Clock out
            </Button>
            {onBreak ? (
              <Button size="sm" variant="sage" onClick={endBreak}>
                End break
              </Button>
            ) : (
              <Button size="sm" variant="soft" onClick={startBreak}>
                Take a break
              </Button>
            )}
          </div>
        </div>
      ) : (
        <Button className="mb-3 w-full" onClick={clockIn} data-testid="work-clock-in">
          ⏱️ Clock in
        </Button>
      )}

      {entries.length > 0 && (
        <ul className="divide-y divide-line">
          {[...entries].reverse().map((e) => {
            const p = e.payload as WorkPayload
            const net = computeNetWorkMs({
              startTime: p.startTime,
              endTime: p.endTime,
              breaks: p.breaks,
              now
            })
            return (
              <li key={e.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">
                    {formatClock(p.startTime)}
                    {p.endTime ? ` – ${formatClock(p.endTime)}` : " – now"}
                  </div>
                  {p.breaks.length > 0 && (
                    <div className="truncate text-xs text-muted">
                      {p.breaks.length} break{p.breaks.length > 1 ? "s" : ""}
                    </div>
                  )}
                </div>
                <span className="text-sm font-bold tabular-nums text-sage">
                  {formatDurationMs(net)}
                </span>
                <IconButton aria-label="Delete session" onClick={() => removeEntry(e.id)}>
                  🗑️
                </IconButton>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-2 border-t border-line pt-2 text-right text-sm font-bold text-muted">
        Total: {formatDurationMs(totalMs)}
      </div>

      <ManualEntryModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        dateId={dateId}
      />
    </ModuleShell>
  )
}

function ManualEntryModal({
  open,
  onClose,
  dateId
}: {
  open: boolean
  onClose: () => void
  dateId: string
}) {
  const [start, setStart] = useState("09:00")
  const [end, setEnd] = useState("17:00")

  const add = async () => {
    const base = dateIdToTimestamp(dateId)
    const startTime = base + hhmmToMs(start)
    const endTime = base + hhmmToMs(end)
    if (endTime <= startTime) return
    await db.trackerEntries.put({
      id: newId(),
      dateId,
      timestamp: startTime,
      type: "WORK",
      payload: {
        startTime,
        endTime,
        breaks: []
      } satisfies WorkPayload
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add work session"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={add} disabled={!start || !end || end <= start}>
            Add
          </Button>
        </>
      }>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-semibold text-muted">
          Start
          <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="text-xs font-semibold text-muted">
          End
          <Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      {end <= start && (
        <p className="mt-2 text-xs text-accent">End must be after start.</p>
      )}
    </Modal>
  )
}
