import { useLiveQuery } from "dexie-react-hooks"
import { useCallback, useState } from "react"

import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Chip } from "~components/ui/Chip"
import { IconButton } from "~components/ui/IconButton"
import { createLocation } from "~db/crud"
import { db } from "~db/db"
import { useLocations } from "~db/hooks"
import type { LocationsPayload } from "~db/types"

const EMPTY_IDS: string[] = []

/** Log the locations you visited. One entry per day (deterministic id). */
export function LocationsModule({ dateId }: ModuleProps) {
  const entryId = `locations-${dateId}`
  const locations = useLocations()
  const entry = useLiveQuery(() => db.trackerEntries.get(entryId), [entryId])
  const visited =
    (entry?.payload as LocationsPayload | undefined)?.locationIds ?? EMPTY_IDS
  const [newName, setNewName] = useState("")

  const save = useCallback(
    async (locationIds: string[]) => {
      await db.trackerEntries.put({
        id: entryId,
        dateId,
        timestamp: Date.now(),
        type: "LOCATIONS",
        payload: { locationIds } satisfies LocationsPayload
      })
    },
    [entryId, dateId]
  )

  const toggle = (id: string) => {
    const next = visited.includes(id)
      ? visited.filter((l) => l !== id)
      : [...visited, id]
    void save(next)
  }

  const addLocation = async () => {
    const name = newName.trim()
    if (!name) return
    const location = await createLocation(name)
    setNewName("")
    if (!visited.includes(location.id)) void save([...visited, location.id])
  }

  return (
    <ModuleShell moduleType="LOCATIONS" icon="📍" title="Locations">
      {locations.length === 0 && (
        <p className="mb-3 text-sm text-muted">
          Where did you go today? Add a place to start logging.
        </p>
      )}

      {locations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {locations.map((l) => (
            <Chip
              key={l.id}
              active={visited.includes(l.id)}
              onClick={() => toggle(l.id)}>
              {l.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-1.5">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void addLocation()}
          placeholder="Add a place…"
          data-testid="location-name-input"
          className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
        <IconButton aria-label="Add location" onClick={() => void addLocation()}>
          ＋
        </IconButton>
      </div>
    </ModuleShell>
  )
}
