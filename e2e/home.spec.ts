import { expect, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

test("home page shows the month calendar and stats", async ({
  context,
  extensionId
}) => {
  const page = await context.newPage()
  await page.goto(appUrl(extensionId))

  await expect(page.getByText("Your junk book at a glance.")).toBeVisible()
  await expect(page.getByText("Active days")).toBeVisible()
  await expect(page.getByText("Work time")).toBeVisible()
})

test("clicking the logo returns home from another view", async ({
  context,
  extensionId
}) => {
  const page = await context.newPage()
  await page.goto(appUrl(extensionId))

  await page.getByTestId("nav-daily").click()
  await expect(page.getByTestId("journal-input")).toBeVisible()

  await page.getByTestId("logo-home").click()
  await expect(page.getByText("Your junk book at a glance.")).toBeVisible()
})
