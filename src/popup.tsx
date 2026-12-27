import { useLiveQuery } from "dexie-react-hooks"
import { useState } from "react"

import "~style.css"

import { Button } from "~components/ui/Button"
import { MOOD_EMOJI, MOOD_LEVELS } from "~constants/trackers"
import { db } from "~db/db"
import type { JournalPayload, MoodPayload } from "~db/types"
import { cn } from "~lib/cn"
import { formatClock, formatDateLabel, todayId } from "~lib/time"
import { useTheme } from "~theme/useTheme"

/** Compact launcher: quick mood + journal capture, and a door to the full app. */
export default function IndexPopup() {
  useTheme()
  const today = todayId()
  const moodId = `mood-${today}`
  const journalId = `journal-${today}`

  const mood = useLiveQuery(() => db.trackerEntries.get(moodId), [moodId])
  const moodValue = (mood?.payload as MoodPayload | undefined)?.value ?? 0
  const tags = (mood?.payload as MoodPayload | undefined)?.tags ?? []

  const [text, setText] = useState("")
  const [saved, setSaved] = useState(false)

  const setMood = async (value: number) => {
    await db.trackerEntries.put({
      id: moodId,
      dateId: today,
      timestamp: Date.now(),
      type: "MOOD",
      payload: { value, tags } satisfies MoodPayload
    })
  }

  const saveJournal = async () => {
    const note = text.trim()
    if (!note) return
    // Append rather than overwrite so a quick note never wipes the day's
    // full journal entry.
    const existing = await db.trackerEntries.get(journalId)
    const prev = (existing?.payload as JournalPayload | undefined)?.text ?? ""
    const stamp = formatClock(Date.now())
    const merged = [prev, `${stamp} — ${note}`].filter(Boolean).join("\n\n")
    await db.trackerEntries.put({
      id: journalId,
      dateId: today,
      timestamp: Date.now(),
      type: "JOURNAL",
      payload: { text: merged } satisfies JournalPayload
    })
    setText("")
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const openFull = () => {
    void chrome.tabs.create({ url: chrome.runtime.getURL("tabs/daily.html") })
  }

  return (
    <div className="w-[360px] p-4">
      <header className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden>
            📔
          </span>
          <span className="font-handwriting text-xl font-bold">Loglett</span>
        </div>
        <span className="text-xs text-muted">{formatDateLabel(today)}</span>
      </header>

      <div className="mb-3">
        <div className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">
          Quick mood
        </div>
        <div className="flex gap-1">
          {MOOD_LEVELS.map((level) => (
            <button
              key={level}
              onClick={() => void setMood(level)}
              className={cn(
                "flex h-10 flex-1 items-center justify-center rounded-lg text-xl transition-colors",
                moodValue === level
                  ? "bg-accentsoft ring-1 ring-accent"
                  : "hover:bg-surface2"
              )}>
              <span className="emoji-ink">{MOOD_EMOJI[level]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Quick note (appends to today's journal)…"
          className="handwriting w-full rounded-lg border border-line bg-surface p-2 text-lg text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
        <div className="mt-1 flex items-center justify-between">
          <span className="text-xs text-muted">{saved ? "Saved ✓" : ""}</span>
          <Button size="sm" onClick={saveJournal} disabled={!text.trim()}>
            Save
          </Button>
        </div>
      </div>

      <Button className="w-full" variant="soft" onClick={openFull}>
        Open full notebook ↗
      </Button>
    </div>
  )
}
