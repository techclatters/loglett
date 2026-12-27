import { describe, expect, it } from "vitest"

import { customEntryLabel, formatCustomFieldValue } from "~lib/custom"
import type { CustomTrackerDef } from "~db/types"

function field(id: string, name: string, type: "number" | "text", unit?: string) {
  return { id, name, type, unit }
}

describe("formatCustomFieldValue", () => {
  it("appends the unit", () => {
    expect(formatCustomFieldValue(field("f", "Amount", "number", "$"), "50")).toBe(
      "50 $"
    )
  })

  it("returns an empty string for a blank value", () => {
    expect(formatCustomFieldValue(field("f", "Amount", "number"), "  ")).toBe("")
  })
})

describe("customEntryLabel", () => {
  const def: CustomTrackerDef = {
    id: "t",
    name: "Spending",
    fields: [
      field("a", "Amount", "number", "$"),
      field("b", "Category", "text"),
      field("c", "Type", "text")
    ],
    color: "#000",
    icon: "⭐",
    createdAt: 0
  }

  it("joins multi-field values with field names", () => {
    const label = customEntryLabel(def, {
      a: "50",
      b: "Food",
      c: "Groceries"
    })
    expect(label).toBe("Amount: 50 $ · Category: Food · Type: Groceries")
  })

  it("omits blank fields", () => {
    const label = customEntryLabel(def, { a: "50", b: "", c: "" })
    expect(label).toBe("Amount: 50 $")
  })

  it("returns just the value for a single-field tracker", () => {
    const single: CustomTrackerDef = {
      ...def,
      fields: [field("a", "Water", "number", "L")]
    }
    expect(customEntryLabel(single, { a: "3" })).toBe("3 L")
  })
})
