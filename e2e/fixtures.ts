import {
  test as base,
  chromium,
  type BrowserContext,
  type Page
} from "@playwright/test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

export const EXTENSION_PATH = path.resolve(
  process.cwd(),
  "build/chrome-mv3-prod"
)

interface ExtensionFixtures {
  extensionId: string
}

/**
 * Launch a fresh persistent Chromium with the built extension loaded, so each
 * test starts from clean IndexedDB/localStorage state.
 */
export const test = base.extend<ExtensionFixtures>({
  context: async ({}, use) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "loglett-e2e-"))
    const context = await chromium.launchPersistentContext(userDataDir, {
      // The default headless shell does not load extensions; the "chromium"
      // channel uses the new headless mode that does.
      channel: "chromium",
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`
      ]
    })
    await use(context)
    await context.close()
    fs.rmSync(userDataDir, { recursive: true, force: true })
  },

  extensionId: async ({ context }, use) => {
    await use(await waitForExtensionId(context))
  }
})

export const expect = test.expect

/**
 * Opens an app page with the first-run welcome pre-dismissed, so flows start
 * on a clean UI. Use the plain `context.newPage()` in tests that exercise the
 * welcome itself.
 */
export async function openApp(
  context: BrowserContext,
  pageUrl: string
): Promise<Page> {
  const page = await context.newPage()
  await page.addInitScript(() => {
    localStorage.setItem("loglett.welcome", "seen")
  })
  await page.goto(pageUrl)
  return page
}

async function waitForExtensionId(context: BrowserContext): Promise<string> {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    const workers = context.serviceWorkers()
    if (workers.length > 0) {
      return new URL(workers[0].url()).host
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error("Timed out waiting for the extension service worker")
}
