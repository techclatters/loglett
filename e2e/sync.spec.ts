import type { BrowserContext, Page } from "@playwright/test"

import { expect, openApp, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

async function openDaily(context: BrowserContext, id: string): Promise<Page> {
  const page = await openApp(context, appUrl(id))
  await page.getByTestId("nav-daily").click()
  return page
}

test("journal edits sync live across two tabs", async ({
  context,
  extensionId
}) => {
  const pageA = await openDaily(context, extensionId)
  const pageB = await openDaily(context, extensionId)

  await pageA.getByTestId("journal-input").fill("Written in tab A")
  await pageA.getByTestId("journal-input").blur()
  await pageA.waitForTimeout(600)

  // Tab B reflects the change without a reload (IndexedDB + BroadcastChannel).
  await expect(pageB.getByTestId("journal-input")).toHaveValue(
    "Written in tab A"
  )
})
