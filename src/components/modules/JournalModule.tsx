import { useLiveQuery } from "dexie-react-hooks"
import { useCallback, useEffect, useRef, useState } from "react"

import { DecorationCanvas } from "~components/modules/DecorationCanvas"
import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { Button } from "~components/ui/Button"
import { IconButton } from "~components/ui/IconButton"
import { Textarea } from "~components/ui/Textarea"
import { STICKER_EMOJIS } from "~constants/trackers"
import { addDecoration, newId } from "~db/crud"
import { db } from "~db/db"
import { useDailyLog } from "~db/hooks"
import type { JournalPayload } from "~db/types"
import { threeWayMerge } from "~lib/merge"
import { fileToPhotoDataUrl } from "~lib/photo"
import { detectExternalEdit } from "~lib/sync"

const randomRotation = () => Math.round(-6 + Math.random() * 12)

/** Free-text diary entry, with pasted stickers + photos. One per day. */
export function JournalModule({ dateId }: ModuleProps) {
  const entryId = `journal-${dateId}`
  const entry = useLiveQuery(() => db.trackerEntries.get(entryId), [entryId])
  const dbText = (entry?.payload as JournalPayload | undefined)?.text ?? ""

  const log = useDailyLog(dateId)
  const decorations = log?.themeConfig.decorations ?? []

  const [text, setText] = useState(dbText)
  const [focused, setFocused] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [mergeHint, setMergeHint] = useState(false)
  const [stickerOpen, setStickerOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const insertModeRef = useRef(false)
  const prevDbText = useRef(dbText)
  const justMerged = useRef(false)

  const save = useCallback(
    async (value: string) => {
      await db.trackerEntries.put({
        id: entryId,
        dateId,
        timestamp: Date.now(),
        type: "JOURNAL",
        payload: { text: value } satisfies JournalPayload
      })
    },
    [entryId, dateId]
  )

  // Hydrate from the DB and detect cross-tab/window edits while typing.
  useEffect(() => {
    if (conflict) return
    if (!focused) {
      if (justMerged.current) {
        justMerged.current = false
        prevDbText.current = dbText
        return
      }
      prevDbText.current = dbText
      setText(dbText)
      return
    }
    if (detectExternalEdit(prevDbText.current, focused, text, dbText)) {
      setConflict(true)
      return
    }
    prevDbText.current = dbText
  }, [dbText, focused, text, conflict])

  // Debounced persist while typing (paused while a conflict is open).
  useEffect(() => {
    if (!focused || conflict) return
    const t = setTimeout(() => void save(text), 400)
    return () => clearTimeout(t)
  }, [text, focused, conflict, save])

  const keepMine = async () => {
    await save(text)
    prevDbText.current = text
    setConflict(false)
  }

  const useLatest = () => {
    setText(dbText)
    prevDbText.current = dbText
    setConflict(false)
  }

  const merge = () => {
    const { text: merged, conflicted: hasConflict } = threeWayMerge(
      prevDbText.current,
      text,
      dbText
    )
    justMerged.current = true
    setText(merged)
    setConflict(false)
    setMergeHint(hasConflict)
    void save(merged)
  }

  const addEmoji = (emoji: string) => {
    void addDecoration(dateId, {
      id: newId(),
      kind: "emoji",
      emoji,
      x: 20 + Math.random() * 60,
      y: 25 + Math.random() * 55,
      size: 44,
      rotation: randomRotation()
    })
  }

  /** Insert an emoji inline into the journal text at the cursor. */
  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    const next = text.slice(0, start) + emoji + text.slice(end)
    setText(next)
    setFocused(true)
    void save(next)
    requestAnimationFrame(() => {
      el?.focus()
      const pos = start + emoji.length
      el?.setSelectionRange(pos, pos)
    })
  }

  /**
   * One emoji picker, two behaviours: insert inline when the cursor is in the
   * journal text, otherwise paste as a movable sticker.
   */
  const pickEmoji = (emoji: string) => {
    if (insertModeRef.current) insertEmoji(emoji)
    else addEmoji(emoji)
    setStickerOpen(false)
  }

  const onPhotoPicked = async (file: File | undefined) => {
    if (!file) return
    const src = await fileToPhotoDataUrl(file)
    void addDecoration(dateId, {
      id: newId(),
      kind: "photo",
      src,
      x: 20 + Math.random() * 60,
      y: 15 + Math.random() * 55,
      size: 140,
      rotation: randomRotation()
    })
  }

  return (
    <ModuleShell
      moduleType="JOURNAL"
      icon="📓"
      title="Journal"
      actions={
        <div className="flex items-center gap-1">
          <div className="relative">
            <IconButton
              aria-label="Add sticker or emoji"
              title="Add a sticker — or click into the text to insert an emoji"
              onMouseDown={() => {
                insertModeRef.current = focused
              }}
              onClick={() => setStickerOpen((v) => !v)}>
              🎨
            </IconButton>
            {stickerOpen && (
              <>
                <button
                  className="fixed inset-0 z-10 cursor-default"
                  onClick={() => setStickerOpen(false)}
                  aria-label="Close sticker picker"
                />
                <div className="paper-card absolute right-0 top-10 z-20 grid w-56 grid-cols-4 gap-1 p-2">
                  {STICKER_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => pickEmoji(emoji)}
                      className="rounded-md p-1.5 text-2xl hover:bg-surface2">
                      {emoji}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <IconButton
            aria-label="Add photo"
            title="Add a photo"
            onClick={() => fileRef.current?.click()}>
            📷
          </IconButton>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              void onPhotoPicked(file)
              e.target.value = ""
            }}
          />
        </div>
      }>
      {conflict && (
        <div
          data-testid="journal-conflict"
          className="mb-3 rounded-lg border border-accent/40 bg-accentsoft/60 p-3">
          <p className="text-sm font-bold text-accent">
            This journal was edited in another tab or window.
          </p>
          <p className="mt-1 text-xs text-muted">
            Merge both versions, or choose which to keep.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              data-testid="journal-merge"
              onClick={merge}>
              Merge changes
            </Button>
            <Button
              size="sm"
              variant="outline"
              data-testid="journal-keep-mine"
              onClick={() => void keepMine()}>
              Keep mine
            </Button>
            <Button
              size="sm"
              variant="outline"
              data-testid="journal-use-latest"
              onClick={useLatest}>
              Use latest
            </Button>
          </div>
        </div>
      )}

      {mergeHint && (
        <div
          data-testid="journal-merge-hint"
          className="mb-3 rounded-lg border border-sage/40 bg-sagesoft/60 p-3 text-xs text-ink">
          Merged, with both versions kept. Review the{" "}
          <code className="text-accent">{"<<<<<<<"}</code> and{" "}
          <code className="text-accent">{">>>>>>>"}</code> sections and edit to
          finish.
        </div>
      )}

      <Textarea
        ref={textareaRef}
        handwriting
        rows={7}
        placeholder="Dear diary…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          if (!conflict) void save(text)
        }}
        data-testid="journal-input"
        aria-label="Journal entry"
      />

      <DecorationCanvas dateId={dateId} decorations={decorations} />
    </ModuleShell>
  )
}
