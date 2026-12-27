import type { ButtonHTMLAttributes } from "react"

import { cn } from "~lib/cn"

/** A compact, borderless icon button. */
export function IconButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg text-lg text-muted",
        "transition-colors hover:bg-surface2 hover:text-ink",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
        className
      )}
      {...props}>
      {children}
    </button>
  )
}
