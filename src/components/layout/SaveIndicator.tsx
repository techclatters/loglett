import { useEffect, useRef, useState } from "react"

import { useDateEntries } from "~db/hooks"
import { cn } from "~lib/cn"

/** A small "auto-saved" indicator that flashes when the day's data changes. */
export function SaveIndicator({ dateId }: { dateId: string }) {
  const entries = useDateEntries(dateId)
  const [flash, setFlash] = useState(false)
  const prev = useRef("")

  const signature = entries
    .map((e) => `${e.id}:${e.timestamp}`)
    .sort()
    .join("|")

  useEffect(() => {
    if (prev.current === "") {
      prev.current = signature
      return
    }
    if (prev.current !== signature) {
      prev.current = signature
      setFlash(true)
      const t = setTimeout(() => setFlash(false), 1400)
      return () => clearTimeout(t)
    }
  }, [signature])

  return (
    <span
      data-testid="save-indicator"
      className={cn(
        "rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors",
        flash ? "bg-sagesoft text-sage" : "text-muted"
      )}>
      {flash ? "Saved ✓" : "✓ Auto-saved"}
    </span>
  )
}
