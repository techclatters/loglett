import type { Page } from "@playwright/test"

import { expect, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

async function openDaily(page: Page, id: string) {
  await page.goto(appUrl(id))
  await page.getByTestId("nav-daily").click()
}

test("journal edits sync live across two tabs", async ({ context, extensionId }) => {
  const pageA = await context.newPage()
  const pageB = await context.newPage()

  await openDaily(pageA, extensionId)
  await openDaily(pageB, extensionId)

  await pageA.getByTestId("journal-input").fill("Written in tab A")
  await pageA.getByTestId("journal-input").blur()
  await pageA.waitForTimeout(600)

  // Tab B reflects the change without a reload (IndexedDB + BroadcastChannel).
  await expect(pageB.getByTestId("journal-input")).toHaveValue("Written in tab A")
})
