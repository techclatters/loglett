import { useLiveQuery } from "dexie-react-hooks"
import { useState } from "react"

import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Button } from "~components/ui/Button"
import { IconButton } from "~components/ui/IconButton"
import { Input } from "~components/ui/Input"
import { Modal } from "~components/ui/Modal"
import {
  HEALTH_CATEGORIES,
  HEALTH_CATEGORY_EMOJI,
  INTENSITY_LEVELS,
  type HealthCategory,
  type Intensity
} from "~constants/trackers"
import { newId } from "~db/crud"
import { db } from "~db/db"
import type { HealthPayload } from "~db/types"

/** Categorized health/exercise logging (weightlifting, cardio, yoga, …). */
export function HealthModule({ dateId }: ModuleProps) {
  const entries =
    useLiveQuery(
      () =>
        db.trackerEntries
          .where("[type+dateId]")
          .equals(["HEALTH", dateId])
          .sortBy("timestamp"),
      [dateId]
    ) ?? []

  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<HealthCategory>("weightlifting")
  const [durationMin, setDurationMin] = useState("30")
  const [intensity, setIntensity] = useState<Intensity>("medium")
  const [note, setNote] = useState("")

  const add = async () => {
    await db.trackerEntries.put({
      id: newId(),
      dateId,
      timestamp: Date.now(),
      type: "HEALTH",
      payload: {
        category,
        durationMin: Number(durationMin) || 0,
        intensity,
        note: note || undefined
      } satisfies HealthPayload
    })
    setOpen(false)
    setNote("")
    setDurationMin("30")
  }

  const remove = (id: string) => void db.trackerEntries.delete(id)

  const totalMin = entries.reduce(
    (sum, e) => sum + ((e.payload as HealthPayload).durationMin ?? 0),
    0
  )

  return (
    <ModuleShell
      moduleType="HEALTH"
      icon="💪"
      title="Health"
      actions={
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
          + Log
        </Button>
      }>
      {entries.length === 0 ? (
        <p className="text-sm text-muted">
          No movement logged today. Add a workout to feel accomplished! 🏃
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((e) => {
            const p = e.payload as HealthPayload
            return (
              <li key={e.id} className="flex items-center gap-2 py-2">
                <span className="text-xl" aria-hidden>
                  {HEALTH_CATEGORY_EMOJI[p.category]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold capitalize">
                    {p.category}
                  </div>
                  {p.note && (
                    <div className="truncate text-xs text-muted">{p.note}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold tabular-nums text-sage">
                    {p.durationMin ?? 0}m
                  </div>
                  <div className="text-xs text-muted">{p.intensity}</div>
                </div>
                <IconButton aria-label="Delete activity" onClick={() => remove(e.id)}>
                  🗑️
                </IconButton>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-2 border-t border-line pt-2 text-right text-sm font-bold text-muted">
        Total: {totalMin} min
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Log activity"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={add}>Save</Button>
          </>
        }>
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-muted">
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as HealthCategory)}
              className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink">
              {HEALTH_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {HEALTH_CATEGORY_EMOJI[c]} {c}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-muted">
              Duration (min)
              <Input
                type="number"
                min={0}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              Intensity
              <select
                value={intensity}
                onChange={(e) => setIntensity(e.target.value as Intensity)}
                className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink">
                {INTENSITY_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs font-semibold text-muted">
            Note
            <Input
              placeholder="Optional"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
      </Modal>
    </ModuleShell>
  )
}
