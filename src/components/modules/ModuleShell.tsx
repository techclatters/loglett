import type { DragEvent, ReactNode } from "react"

import { useModuleDnD } from "~components/modules/dnd"
import { Card } from "~components/ui/Card"
import { MODULE_TINTS } from "~constants/colors"
import type { ModuleKey } from "~constants/trackers"

export interface ModuleProps {
  dateId: string
}

export interface ModuleShellProps {
  /** Which module this shell represents (enables drag reordering + accent tint). */
  moduleType?: ModuleKey
  icon: string
  title: string
  actions?: ReactNode
  children: ReactNode
}

/** Shared header + paper-card wrapper for every entry module. */
export function ModuleShell({
  moduleType,
  icon,
  title,
  actions,
  children
}: ModuleShellProps) {
  const dnd = useModuleDnD()
  const tint = moduleType ? MODULE_TINTS[moduleType] : undefined

  const handleProps =
    dnd && moduleType
      ? {
          draggable: true,
          onDragStart: (e: DragEvent<HTMLButtonElement>) => {
            e.dataTransfer.effectAllowed = "move"
            e.dataTransfer.setData("text/plain", moduleType)
            dnd.beginDrag(moduleType)
          },
          onDragEnd: () => dnd.endDrag()
        }
      : undefined

  return (
    <Card tape className="overflow-visible p-4">
      <header className="mb-3 flex items-center gap-2">
        {handleProps && (
          <button
            type="button"
            aria-label={`Drag ${title} to reorder`}
            className="drag-handle -ml-1 select-none text-lg text-muted/60 hover:text-ink"
            {...handleProps}>
            ⠿
          </button>
        )}
        <span className="emoji-ink text-xl" aria-hidden>
          {icon}
        </span>
        <h3
          className="flex-1 text-sm font-bold uppercase tracking-wide"
          style={tint ? { color: tint } : undefined}>
          {title}
        </h3>
        {actions}
      </header>
      {children}
    </Card>
  )
}
