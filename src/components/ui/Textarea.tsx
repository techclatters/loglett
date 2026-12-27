import { forwardRef, type TextareaHTMLAttributes } from "react"

import { cn } from "~lib/cn"

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Applies handwriting font + lined-paper effect. */
  handwriting?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className, handwriting = false, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink",
          "placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40",
          handwriting && "handwriting writing-lines text-xl",
          className
        )}
        {...props}
      />
    )
  }
)
