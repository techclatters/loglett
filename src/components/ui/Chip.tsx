import type { ButtonHTMLAttributes } from "react"

import { cn } from "~lib/cn"

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  color?: string
}

/** A selectable pill/tag, e.g. for mood tags. */
export function Chip({
  active = false,
  color,
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors",
        active
          ? "border-accent bg-accentsoft text-accent"
          : "border-line bg-surface text-muted hover:border-accent/50 hover:text-ink",
        className
      )}
      style={active && color ? { backgroundColor: `${color}33`, borderColor: color, color } : undefined}
      {...props}>
      {children}
    </button>
  )
}
