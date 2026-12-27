import type { CustomField, CustomTrackerDef } from "~db/types"

/** Render a single custom-field value (appending its unit). */
export function formatCustomFieldValue(
  field: CustomField,
  value: string
): string {
  const v = value.trim()
  if (!v) return ""
  return field.unit ? `${v} ${field.unit}` : v
}

/**
 * A human-readable label for a logged custom entry, e.g.
 * "Amount: $50 · Category: Food" (or just "3 L" for a single field).
 */
export function customEntryLabel(
  def: CustomTrackerDef,
  values: Record<string, string>
): string {
  const parts = def.fields
    .map((f) => {
      const display = formatCustomFieldValue(f, values[f.id] ?? "")
      if (!display) return ""
      return def.fields.length === 1 ? display : `${f.name}: ${display}`
    })
    .filter(Boolean)
  return parts.join(" · ")
}
