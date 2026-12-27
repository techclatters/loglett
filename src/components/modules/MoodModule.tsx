import { useLiveQuery } from "dexie-react-hooks"
import { useCallback, useState } from "react"

import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Chip } from "~components/ui/Chip"
import { IconButton } from "~components/ui/IconButton"
import { MOOD_MAX, MOOD_MIN, MOOD_TAGS } from "~constants/trackers"
import { createCustomMoodTag } from "~db/crud"
import { db } from "~db/db"
import { useCustomMoodTags } from "~db/hooks"
import type { MoodPayload } from "~db/types"
import { formatMood, moodEmoji } from "~lib/mood"

const EMPTY_TAGS: string[] = []

/** Mood slider (1–5) plus tag selection (default + custom). One per day. */
export function MoodModule({ dateId }: ModuleProps) {
  const entryId = `mood-${dateId}`
  const entry = useLiveQuery(() => db.trackerEntries.get(entryId), [entryId])
  const payload = entry?.payload as MoodPayload | undefined
  const value = payload?.value ?? 0
  const tags = payload?.tags ?? EMPTY_TAGS
  const customTags = useCustomMoodTags()
  const [newTag, setNewTag] = useState("")

  const save = useCallback(
    async (next: Partial<MoodPayload>) => {
      await db.trackerEntries.put({
        id: entryId,
        dateId,
        timestamp: Date.now(),
        type: "MOOD",
        payload: {
          value: value || 3,
          tags,
          ...next
        } satisfies MoodPayload
      })
    },
    [entryId, dateId, value, tags]
  )

  const toggleTag = (tag: string) => {
    const next = tags.includes(tag)
      ? tags.filter((t) => t !== tag)
      : [...tags, tag]
    void save({ value: value || 3, tags: next })
  }

  const addCustomTag = async () => {
    const name = newTag.trim().toLowerCase()
    if (!name) return
    const created = await createCustomMoodTag(name)
    setNewTag("")
    if (!tags.includes(created.name)) {
      void save({ value: value || 3, tags: [...tags, created.name] })
    }
  }

  const allTags = [...MOOD_TAGS, ...customTags.map((t) => t.name)]

  return (
    <ModuleShell moduleType="MOOD" icon="🌈" title="Mood & Vibe">
      <div className="mb-3 text-center">
        <div className="emoji-ink text-5xl" aria-hidden>
          {moodEmoji(value)}
        </div>
        <div className="mt-1 text-xs font-semibold text-muted">
          {value
            ? `Feeling ${formatMood(value)} / ${MOOD_MAX}`
            : "How are you feeling?"}
        </div>
      </div>

      <input
        type="range"
        min={MOOD_MIN}
        max={MOOD_MAX}
        step={0.1}
        value={value || 3}
        onChange={(e) => void save({ value: Number(e.target.value) })}
        className="mb-1 w-full cursor-pointer"
        data-testid="mood-slider"
        aria-label="Mood level"
      />
      <div className="mb-3 flex justify-between px-0.5 text-xs text-muted">
        <span>😞</span>
        <span>😐</span>
        <span>😄</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {allTags.map((tag) => (
          <Chip
            key={tag}
            active={tags.includes(tag)}
            onClick={() => toggleTag(tag)}>
            {tag}
          </Chip>
        ))}
      </div>

      <div className="mt-3 flex gap-1.5">
        <input
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void addCustomTag()}
          placeholder="+ add your own tag"
          data-testid="mood-tag-input"
          className="h-8 w-full rounded-full border border-line bg-surface px-3 text-xs text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
        <IconButton aria-label="Add custom tag" onClick={() => void addCustomTag()}>
          ＋
        </IconButton>
      </div>
    </ModuleShell>
  )
}
