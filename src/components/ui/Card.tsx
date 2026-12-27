import type { HTMLAttributes, ReactNode } from "react"

import { cn } from "~lib/cn"

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds a torn-paper bottom edge. */
  torn?: boolean
  /** Renders a washi-tape accent at the top. */
  tape?: boolean
  children?: ReactNode
}

/** A "paper" card — the visual building block of the junk book. */
export function Card({
  torn = false,
  tape = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "paper-card",
        torn && "paper-card--torn",
        tape && "mt-3",
        className
      )}
      {...props}>
      {tape && <span aria-hidden className="tape" />}
      {children}
    </div>
  )
}
