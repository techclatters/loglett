import fs from "node:fs"

import type { BrowserContext } from "@playwright/test"

import { expect, openApp, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

async function openDailyWithText(context: BrowserContext, id: string) {
  const page = await openApp(context, appUrl(id))
  await page.getByTestId("nav-daily").click()
  await page.getByTestId("journal-input").fill("Export test content")
  await page.getByTestId("journal-input").blur()
  await page.waitForTimeout(400)
  return page
}

test("exports the day as Markdown", async ({ context, extensionId }) => {
  const page = await openDailyWithText(context, extensionId)

  const downloadPromise = page.waitForEvent("download")
  await page.getByTestId("export-button").click()
  await page.getByText("📝 Markdown").click()

  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^loglett-.*\.md$/)

  const content = fs.readFileSync(await download.path(), "utf8")
  expect(content).toContain("Export test content")
})

test("exports the day as HTML with a chosen theme", async ({
  context,
  extensionId
}) => {
  const page = await openDailyWithText(context, extensionId)

  const downloadPromise = page.waitForEvent("download")
  await page.getByTestId("export-button").click()
  await page.getByText("🌐 HTML page").click()
  await page.getByText("Dark", { exact: true }).click()

  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^loglett-.*\.html$/)

  const content = fs.readFileSync(await download.path(), "utf8")
  expect(content).toContain("Export test content")
  expect(content).toContain("--bg:#1F1B17") // dark theme applied
})

test("exports the day as PDF with a chosen theme", async ({
  context,
  extensionId
}) => {
  const page = await openDailyWithText(context, extensionId)

  const downloadPromise = page.waitForEvent("download")
  await page.getByTestId("export-button").click()
  await page.getByText("📄 PDF").click()
  await page.getByText("Light", { exact: true }).click()

  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^loglett-.*\.pdf$/)

  // Consume the download and confirm it's a real PDF (magic bytes).
  const bytes = fs.readFileSync(await download.path())
  expect(bytes.slice(0, 5).toString()).toBe("%PDF-")
})
