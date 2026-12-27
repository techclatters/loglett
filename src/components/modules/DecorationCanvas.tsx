import { useEffect, useRef, useState } from "react"

import { DecorationItem } from "~components/modules/Decoration"
import { removeDecoration, updateDecoration } from "~db/crud"
import type { Decoration } from "~db/types"

const clamp = (v: number) => Math.min(100, Math.max(0, v))

/**
 * The journal's free-form paste area: stickers and photos float here and can be
 * dragged to arrange them.
 */
export function DecorationCanvas({
  dateId,
  decorations
}: {
  dateId: string
  decorations: Decoration[]
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState(decorations)

  useEffect(() => setItems(decorations), [decorations])

  return (
    <div
      ref={containerRef}
      className="relative mt-4 min-h-[200px] overflow-hidden rounded-lg border border-dashed border-line bg-surface2/20">
      {items.length === 0 && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-muted/60">
          Paste stickers &amp; photos here — drag to arrange them.
        </p>
      )}
      {items.map((item) => (
        <DraggableDecoration
          key={item.id}
          item={item}
          containerRef={containerRef}
          onMove={(patch) =>
            setItems((prev) =>
              prev.map((x) => (x.id === item.id ? { ...x, ...patch } : x))
            )
          }
          onCommit={(id, patch) => void updateDecoration(dateId, id, patch)}
          onRemove={(id) => {
            setItems((prev) => prev.filter((x) => x.id !== id))
            void removeDecoration(dateId, id)
          }}
        />
      ))}
    </div>
  )
}

function DraggableDecoration({
  item,
  containerRef,
  onMove,
  onCommit,
  onRemove
}: {
  item: Decoration
  containerRef: React.RefObject<HTMLDivElement>
  onMove: (patch: Partial<Decoration>) => void
  onCommit: (id: string, patch: Partial<Decoration>) => void
  onRemove: (id: string) => void
}) {
  const latest = useRef({ x: item.x, y: item.y })

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return

    const startX = e.clientX
    const startY = e.clientY
    const origX = item.x
    const origY = item.y

    const move = (ev: PointerEvent) => {
      const nx = clamp(origX + ((ev.clientX - startX) / rect.width) * 100)
      const ny = clamp(origY + ((ev.clientY - startY) / rect.height) * 100)
      latest.current = { x: nx, y: ny }
      onMove({ x: nx, y: ny })
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      onCommit(item.id, latest.current)
    }

    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  return (
    <div
      className="absolute cursor-move select-none"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        transform: `translate(-50%, -50%) rotate(${item.rotation ?? 0}deg)`,
        touchAction: "none"
      }}
      onPointerDown={handlePointerDown}>
      <DecorationItem item={item} onRemove={() => onRemove(item.id)} />
    </div>
  )
}
