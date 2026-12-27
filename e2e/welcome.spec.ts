import { expect, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

test("shows the first-run welcome once and captures the name", async ({
  context,
  extensionId
}) => {
  const page = await context.newPage()
  await page.goto(appUrl(extensionId))

  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()

  await page.getByTestId("welcome-name").fill("Scarlett")
  await page.getByRole("button", { name: /start journaling/i }).click()
  await expect(dialog).toHaveCount(0)

  // A reload never shows it again, and the captured name shows up on home.
  await page.reload()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(
    page.getByText("Scarlett's junk book at a glance.")
  ).toBeVisible()
})
