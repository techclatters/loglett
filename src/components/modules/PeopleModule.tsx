import { useLiveQuery } from "dexie-react-hooks"
import { useCallback, useState } from "react"

import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Chip } from "~components/ui/Chip"
import { IconButton } from "~components/ui/IconButton"
import { createPerson } from "~db/crud"
import { db } from "~db/db"
import { usePeople } from "~db/hooks"
import type { PeoplePayload } from "~db/types"

const EMPTY_IDS: string[] = []

/** Log who you spent the day with. One entry per day (deterministic id). */
export function PeopleModule({ dateId }: ModuleProps) {
  const entryId = `people-${dateId}`
  const people = usePeople()
  const entry = useLiveQuery(() => db.trackerEntries.get(entryId), [entryId])
  const present =
    (entry?.payload as PeoplePayload | undefined)?.personIds ?? EMPTY_IDS
  const [newName, setNewName] = useState("")

  const save = useCallback(
    async (personIds: string[]) => {
      await db.trackerEntries.put({
        id: entryId,
        dateId,
        timestamp: Date.now(),
        type: "PEOPLE",
        payload: { personIds } satisfies PeoplePayload
      })
    },
    [entryId, dateId]
  )

  const toggle = (id: string) => {
    const next = present.includes(id)
      ? present.filter((p) => p !== id)
      : [...present, id]
    void save(next)
  }

  const addPerson = async () => {
    const name = newName.trim()
    if (!name) return
    const person = await createPerson(name)
    setNewName("")
    if (!present.includes(person.id)) void save([...present, person.id])
  }

  return (
    <ModuleShell moduleType="PEOPLE" icon="👥" title="People">
      {people.length === 0 && (
        <p className="mb-3 text-sm text-muted">
          Who did you spend today with? Add a name to start logging.
        </p>
      )}

      {people.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {people.map((p) => (
            <Chip
              key={p.id}
              active={present.includes(p.id)}
              onClick={() => toggle(p.id)}>
              {p.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-1.5">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void addPerson()}
          placeholder="Add a person…"
          data-testid="person-name-input"
          className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
        <IconButton aria-label="Add person" onClick={() => void addPerson()}>
          ＋
        </IconButton>
      </div>
    </ModuleShell>
  )
}
