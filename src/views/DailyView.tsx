import { useMemo, useRef, useState, type ReactNode } from "react"

import { SaveIndicator } from "~components/layout/SaveIndicator"
import { ModuleDnDContext } from "~components/modules/dnd"
import { MODULE_COMPONENTS } from "~components/modules/registry"
import { Button } from "~components/ui/Button"
import { IconButton } from "~components/ui/IconButton"
import { Modal } from "~components/ui/Modal"
import type { ModuleKey } from "~constants/trackers"
import { useDateEntries } from "~db/hooks"
import {
  buildDailyHtml,
  buildDailyText,
  downloadHtml,
  downloadText,
  exportElementToPdf,
  type ExportTheme
} from "~lib/export"
import { cn } from "~lib/cn"
import { getModuleLayout, normalizeModuleLayout, setModuleLayout } from "~lib/modules"
import { formatDateLabel, shiftDateId, todayId } from "~lib/time"
import { useAppStore } from "~store/useAppStore"

/** The unified daily canvas aggregating all entry modules. */
export function DailyView() {
  const dateId = useAppStore((s) => s.selectedDateId)
  const setSelectedDateId = useAppStore((s) => s.setSelectedDateId)

  const entries = useDateEntries(dateId)
  const [layout, setLayout] = useState<ModuleKey[]>(getModuleLayout)

  const canvasRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<ModuleKey | null>(null)
  const [dragOver, setDragOver] = useState<ModuleKey | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportTarget, setExportTarget] = useState<"pdf" | "html" | null>(null)

  const dnd = useMemo(
    () => ({
      dragging,
      beginDrag: (key: ModuleKey) => setDragging(key),
      endDrag: () => {
        setDragging(null)
        setDragOver(null)
      }
    }),
    [dragging]
  )

  const move = (from: ModuleKey, to: ModuleKey) => {
    if (from === to) return
    const next = [...layout]
    const i = next.indexOf(from)
    const j = next.indexOf(to)
    if (i < 0 || j < 0) return
    next.splice(i, 1)
    next.splice(j, 0, from)
    const normalized = normalizeModuleLayout(next)
    setModuleLayout(normalized)
    setLayout(normalized)
    setDragging(null)
    setDragOver(null)
  }

  const handlePdf = async (theme: ExportTheme) => {
    if (!canvasRef.current) return
    await exportElementToPdf(
      canvasRef.current,
      `loglett-${dateId}.pdf`,
      theme
    )
  }

  const handleHtml = (theme: ExportTheme) =>
    downloadHtml(
      `loglett-${dateId}.html`,
      buildDailyHtml(dateId, entries, theme)
    )

  const handleText = () =>
    downloadText(`loglett-${dateId}.md`, buildDailyText(dateId, entries))

  return (
    <ModuleDnDContext.Provider value={dnd}>
      <div className="mx-auto max-w-3xl px-4 py-6">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-handwriting text-3xl font-bold">
            {formatDateLabel(dateId)}
          </h1>
          <div className="flex items-center gap-1.5">
            <SaveIndicator dateId={dateId} />
            <IconButton
              aria-label="Previous day"
              onClick={() => setSelectedDateId(shiftDateId(dateId, -1))}>
              ‹
            </IconButton>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedDateId(todayId())}>
              Today
            </Button>
            <IconButton
              aria-label="Next day"
              onClick={() => setSelectedDateId(shiftDateId(dateId, 1))}>
              ›
            </IconButton>

            <div className="relative">
              <Button
                size="sm"
                variant="outline"
                data-testid="export-button"
                onClick={() => setExportOpen((v) => !v)}>
                ⬇ Export
              </Button>
              {exportOpen && (
                <>
                  <button
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setExportOpen(false)}
                    aria-label="Close export menu"
                  />
                  <div className="paper-card absolute right-0 top-10 z-20 w-44 overflow-hidden p-1">
                    <MenuItem
                      onClick={() => {
                        setExportOpen(false)
                        setExportTarget("pdf")
                      }}>
                      📄 PDF
                    </MenuItem>
                    <MenuItem
                      onClick={() => {
                        setExportOpen(false)
                        setExportTarget("html")
                      }}>
                      🌐 HTML page
                    </MenuItem>
                    <MenuItem
                      onClick={() => {
                        setExportOpen(false)
                        handleText()
                      }}>
                      📝 Markdown
                    </MenuItem>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <div ref={canvasRef} className="relative space-y-5 pb-8">
          {layout.length === 0 && (
            <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
              No blocks are enabled — turn some on in Settings → Blocks.
            </p>
          )}
          {layout.map((key) => {
            const Component = MODULE_COMPONENTS[key]
            const isTarget = dragging && dragging !== key && dragOver === key
            return (
              <div
                key={`${dateId}-${key}`}
                className={cn(
                  "relative rounded-lg transition-opacity",
                  isTarget && "opacity-60"
                )}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragging && dragging !== key) setDragOver(key)
                }}
                onDragLeave={() => setDragOver((v) => (v === key ? null : v))}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragging) move(dragging, key)
                }}>
                {isTarget && (
                  <div className="absolute inset-x-0 -top-2.5 h-1 rounded-full bg-accent" />
                )}
                <Component dateId={dateId} />
              </div>
            )
          })}
        </div>

        <ExportThemeModal
          open={exportTarget !== null}
          format={exportTarget ?? "pdf"}
          onClose={() => setExportTarget(null)}
          onPick={(theme) => {
            setExportTarget(null)
            if (exportTarget === "pdf") void handlePdf(theme)
            else handleHtml(theme)
          }}
        />
      </div>
    </ModuleDnDContext.Provider>
  )
}

function MenuItem({
  onClick,
  children
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-surface2">
      {children}
    </button>
  )
}

function ExportThemeModal({
  open,
  format,
  onClose,
  onPick
}: {
  open: boolean
  format: "pdf" | "html"
  onClose: () => void
  onPick: (theme: ExportTheme) => void
}) {
  return (
    <Modal open={open} onClose={onClose} title={`Export ${format.toUpperCase()} — choose theme`}>
      <p className="mb-4 text-sm text-muted">
        Pick a theme so this day looks consistent, no matter how you're viewing
        the app right now.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <ThemeChoice emoji="☀️" label="Light" onClick={() => onPick("light")} />
        <ThemeChoice emoji="🌙" label="Dark" onClick={() => onPick("dark")} />
      </div>
    </Modal>
  )
}

function ThemeChoice({
  emoji,
  label,
  onClick
}: {
  emoji: string
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface p-5 text-ink transition-colors hover:border-accent hover:bg-surface2">
      <span className="text-3xl">{emoji}</span>
      <span className="text-sm font-bold">{label}</span>
    </button>
  )
}
