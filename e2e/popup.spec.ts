import { expect, test } from "./fixtures"

test("popup renders the quick-capture launcher", async ({
  context,
  extensionId
}) => {
  const page = await context.newPage()
  await page.goto(`chrome-extension://${extensionId}/popup.html`)

  await expect(page.getByText("Loglett")).toBeVisible()
  await expect(page.getByText("Open full notebook")).toBeVisible()
})
