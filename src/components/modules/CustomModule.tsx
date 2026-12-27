import { useLiveQuery } from "dexie-react-hooks"
import { useState } from "react"

import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Button } from "~components/ui/Button"
import { newId } from "~db/crud"
import { db } from "~db/db"
import { useCustomTrackers } from "~db/hooks"
import type {
  CustomPayload,
  CustomTrackerDef,
  TrackerEntry
} from "~db/types"
import { customEntryLabel } from "~lib/custom"

/** User-defined multi-field trackers (e.g. Spending: amount, type, category). */
export function CustomModule({ dateId }: ModuleProps) {
  const trackers = useCustomTrackers()
  const entries =
    useLiveQuery(
      () =>
        db.trackerEntries
          .where("[type+dateId]")
          .equals(["CUSTOM", dateId])
          .sortBy("timestamp"),
      [dateId]
    ) ?? []

  if (trackers.length === 0) {
    return (
      <ModuleShell moduleType="CUSTOM" icon="✨" title="Custom">
        <p className="text-sm text-muted">
          Track anything — create a tracker in the Settings tab.
        </p>
      </ModuleShell>
    )
  }

  return (
    <ModuleShell moduleType="CUSTOM" icon="✨" title="Custom">
      <div className="space-y-3">
        {trackers.map((t) => (
          <TrackerRow
            key={t.id}
            tracker={t}
            dateId={dateId}
            values={entries.filter(
              (e) => (e.payload as CustomPayload).trackerId === t.id
            )}
          />
        ))}
      </div>
    </ModuleShell>
  )
}

function TrackerRow({
  tracker,
  dateId,
  values
}: {
  tracker: CustomTrackerDef
  dateId: string
  values: TrackerEntry[]
}) {
  const [form, setForm] = useState<Record<string, string>>({})

  const setValue = (fieldId: string, value: string) =>
    setForm((prev) => ({ ...prev, [fieldId]: value }))

  const log = async () => {
    const label = customEntryLabel(tracker, form)
    if (!label) return
    await db.trackerEntries.put({
      id: newId(),
      dateId,
      timestamp: Date.now(),
      type: "CUSTOM",
      payload: { trackerId: tracker.id, values: form, label } satisfies CustomPayload
    })
    setForm({})
  }

  return (
    <div className="rounded-lg border border-line bg-surface2/40 p-3">
      <div className="mb-2 flex items-center gap-2">
        <span style={{ color: tracker.color }}>{tracker.icon}</span>
        <span className="text-sm font-bold">{tracker.name}</span>
      </div>

      {values.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {values.map((v) => {
            const payload = v.payload as CustomPayload
            return (
              <span
                key={v.id}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: `${tracker.color}22`,
                  color: tracker.color
                }}>
                {payload.label}
                <button
                  onClick={() => void db.trackerEntries.delete(v.id)}
                  className="opacity-60 hover:opacity-100"
                  aria-label="Remove value">
                  ✕
                </button>
              </span>
            )
          })}
        </div>
      )}

      <div className="space-y-1.5">
        {tracker.fields.map((f) => (
          <div key={f.id} className="flex items-center gap-2">
            <label className="w-24 shrink-0 text-xs font-semibold text-muted">
              {f.name}
              {f.unit ? ` (${f.unit})` : ""}
            </label>
            <input
              type={f.type === "number" ? "number" : "text"}
              step="any"
              value={form[f.id] ?? ""}
              onChange={(e) => setValue(f.id, e.target.value)}
              placeholder={f.name}
              className="h-8 w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
        ))}
      </div>

      <Button size="sm" className="mt-2" onClick={() => void log()}>
        Log
      </Button>
    </div>
  )
}
