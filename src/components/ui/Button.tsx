import type { ButtonHTMLAttributes, ReactNode } from "react"

import { cn } from "~lib/cn"

type Variant = "primary" | "soft" | "ghost" | "outline" | "sage" | "danger"
type Size = "sm" | "md" | "lg" | "icon"

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent/90 shadow-sm",
  soft: "bg-accentsoft text-accent hover:bg-accentsoft/70",
  ghost: "bg-transparent text-ink hover:bg-surface2",
  outline: "bg-transparent border border-line text-ink hover:bg-surface2",
  sage: "bg-sage text-white hover:bg-sage/90 shadow-sm",
  danger: "bg-transparent text-accent hover:bg-accentsoft/60"
}

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm rounded-md",
  md: "h-10 px-4 text-sm rounded-lg",
  lg: "h-12 px-6 text-base rounded-xl",
  icon: "h-9 w-9 rounded-lg"
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children?: ReactNode
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold transition",
        "active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
        "disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}>
      {children}
    </button>
  )
}
