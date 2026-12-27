import type { Decoration } from "~db/types"

/**
 * Renders a single pasted decoration: an emoji sticker (washi tape) or an
 * instant-camera photo print (plastic tape). `size` overrides the item's own
 * size (used for the album's thumbnails).
 */
export function DecorationItem({
  item,
  size,
  onRemove
}: {
  item: Decoration
  size?: number
  onRemove?: () => void
}) {
  const px = size ?? item.size

  const removeButton = onRemove ? (
    <button
      onClick={onRemove}
      aria-label="Remove decoration"
      className="absolute -right-2 -top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink/70 text-[10px] leading-none text-white opacity-0 transition-opacity group-hover:opacity-100">
      ✕
    </button>
  ) : null

  if (item.kind === "photo") {
    return (
      <figure
        className="group relative inline-block bg-white p-1.5 pb-3 shadow-card"
        style={{ width: px }}>
        <span className="plastic-tape" aria-hidden />
        <span className="plastic-tape plastic-tape--bottom" aria-hidden />
        <img
          src={item.src}
          alt={item.caption ?? "photo"}
          className="block w-full object-cover"
          style={{ height: px }}
        />
        {item.caption && (
          <figcaption className="handwriting mt-0.5 truncate text-center text-xs text-neutral-600">
            {item.caption}
          </figcaption>
        )}
        {removeButton}
      </figure>
    )
  }

  return (
    <span
      className="emoji-ink group relative inline-block leading-none"
      style={{ fontSize: px }}>
      {item.emoji}
      {removeButton}
    </span>
  )
}
