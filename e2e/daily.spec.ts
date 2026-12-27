import type { Page } from "@playwright/test"

import { expect, test } from "./fixtures"

const appUrl = (id: string) => `chrome-extension://${id}/tabs/daily.html`

async function openDaily(page: Page, id: string) {
  await page.goto(appUrl(id))
  await page.getByTestId("nav-daily").click()
}

test.describe("daily view", () => {
  test("writes and persists a journal entry", async ({ context, extensionId }) => {
    const page = await context.newPage()
    await openDaily(page, extensionId)

    const journal = page.getByTestId("journal-input")
    await journal.fill("Today I shipped a feature 🎉")
    await journal.blur()
    await page.waitForTimeout(600)

    await page.reload()
    await page.getByTestId("nav-daily").click()
    await expect(page.getByTestId("journal-input")).toHaveValue(
      "Today I shipped a feature 🎉"
    )
  })

  test("logs a mood from the slider (0.1 granularity)", async ({ context, extensionId }) => {
    const page = await context.newPage()
    await openDaily(page, extensionId)

    const slider = page.getByTestId("mood-slider")
    await slider.focus()
    await page.keyboard.press("ArrowRight")
    await page.waitForTimeout(600)

    await page.reload()
    await page.getByTestId("nav-daily").click()
    await expect(page.getByTestId("mood-slider")).toHaveValue("3.1")
  })

  test("clocks in and out for work", async ({ context, extensionId }) => {
    const page = await context.newPage()
    await openDaily(page, extensionId)

    await page.getByTestId("work-clock-in").click()
    await expect(page.getByTestId("work-clock-out")).toBeVisible()

    await page.getByTestId("work-clock-out").click()
    await expect(page.getByTestId("work-clock-in")).toBeVisible()
  })

  test("cycles the theme to dark mode", async ({ context, extensionId }) => {
    const page = await context.newPage()
    await page.goto(appUrl(extensionId))

    const toggle = page.getByTestId("theme-toggle")
    await toggle.click()
    await toggle.click()
    await expect(page.locator("html")).toHaveClass(/dark/)
  })

  test("adds a person and logs their presence", async ({ context, extensionId }) => {
    const page = await context.newPage()
    await openDaily(page, extensionId)

    await page.getByTestId("person-name-input").fill("Sam")
    await page.getByLabel("Add person").click()

    await expect(page.getByText("Sam", { exact: true })).toBeVisible()
  })

  test("adds a location and logs a visit", async ({ context, extensionId }) => {
    const page = await context.newPage()
    await openDaily(page, extensionId)

    await page.getByTestId("location-name-input").fill("Gym")
    await page.getByLabel("Add location").click()

    await expect(page.getByText("Gym", { exact: true })).toBeVisible()
  })
})
