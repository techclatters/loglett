import { expect, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

test("creates and deletes a custom tracker", async ({ context, extensionId }) => {
  const page = await context.newPage()
  await page.goto(appUrl(extensionId))

  await page.getByTestId("nav-settings").click()

  await page.getByTestId("tracker-name").fill("Water")
  await page.getByTestId("add-tracker").click()

  await expect(page.getByText("Water", { exact: true })).toBeVisible()

  await page.getByLabel("Delete Water").click()
  await expect(page.getByText("Water", { exact: true })).toHaveCount(0)
})

test("hiding a block removes it from the daily view", async ({ context, extensionId }) => {
  const page = await context.newPage()
  await page.goto(appUrl(extensionId))

  await page.getByTestId("nav-settings").click()
  await page.getByLabel("Hide Work & Time").click()

  await page.getByTestId("nav-daily").click()
  await expect(page.getByTestId("work-clock-in")).toHaveCount(0)
  await expect(page.getByTestId("journal-input")).toBeVisible()
})
