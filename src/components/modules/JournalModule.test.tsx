import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { JournalModule } from "~components/modules/JournalModule"
import { db } from "~db/db"

const DATE_ID = "2026-01-15"
const ENTRY_ID = `journal-${DATE_ID}`

async function resetDb() {
  await Promise.all([
    db.dailyLogs.clear(),
    db.trackerEntries.clear(),
    db.customTrackers.clear(),
    db.monthlyLogs.clear(),
    db.people.clear(),
    db.customMoodTags.clear()
  ])
}

beforeEach(resetDb)

function seed(text: string) {
  return db.trackerEntries.put({
    id: ENTRY_ID,
    dateId: DATE_ID,
    timestamp: 1,
    type: "JOURNAL",
    payload: { text }
  })
}

function externalWrite(text: string) {
  return db.trackerEntries.put({
    id: ENTRY_ID,
    dateId: DATE_ID,
    timestamp: 2,
    type: "JOURNAL",
    payload: { text }
  })
}

async function startEditing() {
  const user = userEvent.setup()
  render(<JournalModule dateId={DATE_ID} />)
  const textarea = await screen.findByTestId("journal-input")
  await waitFor(() => expect(textarea).toHaveValue("original"))
  await user.clear(textarea)
  await user.type(textarea, "my edits")
  return { user, textarea }
}

describe("JournalModule cross-tab conflict", () => {
  it("warns when the journal is edited elsewhere while typing", async () => {
    await seed("original")
    await startEditing()

    await externalWrite("external edit")

    await waitFor(() =>
      expect(screen.getByTestId("journal-conflict")).toBeInTheDocument()
    )
  })

  it("adopts the latest version when chosen", async () => {
    await seed("original")
    const { user, textarea } = await startEditing()

    await externalWrite("external edit")
    await waitFor(() =>
      expect(screen.getByTestId("journal-conflict")).toBeInTheDocument()
    )

    await user.click(screen.getByTestId("journal-use-latest"))
    await waitFor(() => expect(textarea).toHaveValue("external edit"))
    expect(screen.queryByTestId("journal-conflict")).not.toBeInTheDocument()
  })

  it("keeps the local version when chosen", async () => {
    await seed("original")
    const { user } = await startEditing()

    await externalWrite("external edit")
    await waitFor(() =>
      expect(screen.getByTestId("journal-conflict")).toBeInTheDocument()
    )

    await user.click(screen.getByTestId("journal-keep-mine"))

    await waitFor(async () => {
      const e = await db.trackerEntries.get(ENTRY_ID)
      expect((e?.payload as { text: string }).text).toBe("my edits")
    })
  })

  it("merges both versions and keeps them in the result", async () => {
    await seed("original")
    const { user, textarea } = await startEditing()

    await externalWrite("external edit")
    await waitFor(() =>
      expect(screen.getByTestId("journal-conflict")).toBeInTheDocument()
    )

    await user.click(screen.getByTestId("journal-merge"))

    await waitFor(() => {
      expect((textarea as HTMLTextAreaElement).value).toContain("my edits")
      expect((textarea as HTMLTextAreaElement).value).toContain("external edit")
    })

    // The merge hint is shown because the two edits overlap.
    expect(screen.getByTestId("journal-merge-hint")).toBeInTheDocument()
  })
})
