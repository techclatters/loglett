// Generates Chrome Web Store screenshots (1280x800) and a popup capture
// (640x400) into store-assets/ from the built extension with seeded demo
// data. Requires the one-time `npx playwright install chromium`.
//
// Run with `npm run screenshots` (builds the extension first if needed).
/* global indexedDB, localStorage, document */
import { execSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { chromium } from "@playwright/test"

const root = process.cwd()
const outDir = path.join(root, "store-assets")
const extensionPath = path.join(root, "build", "chrome-mv3-prod")

if (!fs.existsSync(path.join(extensionPath, "manifest.json"))) {
  console.log("Building extension…")
  execSync("npx plasmo build", { stdio: "inherit", cwd: root })
}
fs.mkdirSync(outDir, { recursive: true })

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "loglett-shots-"))
const context = await chromium.launchPersistentContext(userDataDir, {
  channel: "chromium",
  args: [
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`
  ],
  viewport: { width: 1280, height: 800 }
})

// Discover the extension id from the service worker (same trick as e2e).
let extensionId = ""
for (let i = 0; i < 75 && !extensionId; i++) {
  const workers = context.serviceWorkers()
  if (workers.length > 0) extensionId = new URL(workers[0].url()).host
  else await new Promise((r) => setTimeout(r, 200))
}
if (!extensionId) throw new Error("Extension service worker not found")
const appUrl = `chrome-extension://${extensionId}/tabs/daily.html`
const popupUrl = `chrome-extension://${extensionId}/popup.html`

// Seed ~3 weeks of cozy demo data straight into IndexedDB (raw writes with
// the same schema Dexie declares), then set the profile name.
const seeder = await context.newPage()
await seeder.goto(popupUrl)
// Wait for the popup UI (and thus Dexie) to mount before touching IndexedDB.
await seeder.getByText("Open full notebook").waitFor()
await seeder.evaluate(async () => {
  const pad = (n) => String(n).padStart(2, "0")
  const dayId = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const at = (id, hh, mm) =>
    new Date(`${id}T${pad(hh)}:${pad(mm)}:00`).getTime()

  const journals = [
    "Slow morning with coffee and a good book. The light was perfect.",
    "Shipped the new feature! Team lunch afterwards was a huge win.",
    "Ran 5k along the river before work. Legs are tired but happy.",
    "Quiet day — mostly calls and emails. Kept the desk tidy though.",
    "Dinner with Mom. She made her famous soup. Grateful for small things.",
    "Started the week with a clear plan. Three deep-work blocks done.",
    "Gym session: new personal best on squats today 💪",
    "Rainy afternoon. Journaling, tea, and a stack of unread mail.",
    "Fixed that pesky bug from Monday. Sometimes simplicity wins.",
    "Movie night with Sam — an old western, popcorn everywhere.",
    "Long walk after work. Thought through next week's priorities.",
    "Weekend reset: laundry, groceries, and one very good nap.",
    "Called an old friend. We talked for an hour without noticing.",
    "Cooked pasta from scratch. ambitious but delicious.",
    "Early start. The city was still asleep when I started writing."
  ]
  const moods = [
    4.2, 3.8, 4.5, 3.4, 4.8, 4.0, 4.4, 3.6, 4.1, 4.6, 3.9, 4.3, 4.7, 3.5, 4.2
  ]
  const moodTags = [
    ["calm", "grateful"],
    ["excited"],
    ["energetic"],
    ["tired"],
    ["happy", "grateful"],
    ["calm"],
    ["energetic"],
    ["relaxed"],
    ["happy"],
    ["happy"],
    ["calm"],
    ["relaxed"],
    ["grateful"],
    ["stressed"],
    ["energetic"]
  ]

  const entries = []
  const today = new Date()
  let j = 0
  for (let i = 20; i >= 0; i--) {
    const dt = new Date(today)
    dt.setDate(dt.getDate() - i)
    const id = dayId(dt)
    const text = journals[j % journals.length]
    const value = moods[j % moods.length]
    const tags = moodTags[j % moodTags.length]
    j++

    entries.push({
      id: `JOURNAL-${id}`,
      dateId: id,
      timestamp: at(id, 21, 0),
      type: "JOURNAL",
      "[type+dateId]": ["JOURNAL", id],
      payload: { text }
    })
    entries.push({
      id: `MOOD-${id}`,
      dateId: id,
      timestamp: at(id, 8, 30),
      type: "MOOD",
      "[type+dateId]": ["MOOD", id],
      payload: { value, tags }
    })
    // Work on most days (incl. today, so the daily shot shows a session):
    // 9:30–~17:30 with a 30m lunch break.
    if (i % 7 !== 6) {
      const start = at(id, 9, 30)
      const end = at(id, 17, 0) + (j % 3) * 20 * 60000
      entries.push({
        id: `WORK-${id}`,
        dateId: id,
        timestamp: start,
        type: "WORK",
        "[type+dateId]": ["WORK", id],
        payload: {
          startTime: start,
          endTime: end,
          breaks: [{ id: `b-${id}`, start: at(id, 12, 30), end: at(id, 13, 0) }]
        }
      })
    }
    // Health every third day.
    if (i % 3 === 0) {
      const cat = ["running", "yoga", "weightlifting", "walking", "cycling"][
        ((i / 3) % 5) | 0
      ]
      entries.push({
        id: `HEALTH-${id}`,
        dateId: id,
        timestamp: at(id, 7, 0),
        type: "HEALTH",
        "[type+dateId]": ["HEALTH", id],
        payload: {
          category: cat,
          durationMin: 30 + (i % 4) * 10,
          intensity: ["low", "medium", "high"][i % 3],
          note: ""
        }
      })
    }
    // Water tracker on most days.
    if (i % 2 === 0) {
      entries.push({
        id: `CUSTOM-tr-water-${id}`,
        dateId: id,
        timestamp: at(id, 20, 0),
        type: "CUSTOM",
        "[type+dateId]": ["CUSTOM", id],
        payload: {
          trackerId: "tr-water",
          values: { "f-glasses": String(6 + (i % 4)) },
          label: `Glasses: ${6 + (i % 4)} glasses`
        }
      })
    }
    // People & locations a few times a week.
    if (i % 5 === 0) {
      entries.push({
        id: `PEOPLE-${id}`,
        dateId: id,
        timestamp: at(id, 19, 0),
        type: "PEOPLE",
        "[type+dateId]": ["PEOPLE", id],
        payload: { personIds: i % 10 === 0 ? ["p-mom"] : ["p-sam"] }
      })
    }
    if (i % 4 === 0) {
      entries.push({
        id: `LOCATIONS-${id}`,
        dateId: id,
        timestamp: at(id, 10, 0),
        type: "LOCATIONS",
        "[type+dateId]": ["LOCATIONS", id],
        payload: { locationIds: i % 8 === 0 ? ["l-gym"] : ["l-cafe"] }
      })
    }
  }

  const defs = [
    {
      id: "tr-water",
      name: "Water",
      fields: [
        { id: "f-glasses", name: "Glasses", type: "number", unit: "glasses" }
      ],
      color: "#81B29A",
      icon: "💧",
      createdAt: Date.now()
    }
  ]
  const people = [
    { id: "p-mom", name: "Mom", createdAt: Date.now() },
    { id: "p-sam", name: "Sam", createdAt: Date.now() }
  ]
  const locations = [
    { id: "l-cafe", name: "Café", createdAt: Date.now() },
    { id: "l-gym", name: "Gym", createdAt: Date.now() }
  ]
  // A couple of pasted stickers on today's journal page (junk-book look).
  const todayId = dayId(today)
  const dailyLogs = [
    {
      id: todayId,
      date: at(todayId, 0, 0),
      themeConfig: {
        decorations: [
          { id: "d-1", kind: "emoji", emoji: "🌸", x: 8, y: 6, size: 44, rotation: -12 },
          { id: "d-2", kind: "emoji", emoji: "☕", x: 86, y: 10, size: 40, rotation: 9 },
          { id: "d-3", kind: "emoji", emoji: "⭐", x: 12, y: 78, size: 34, rotation: 18 }
        ]
      }
    }
  ]

  // The popup's own Dexie instance owns the schema (created on mount above).
  // Open the existing database without a version and poll until its stores
  // exist, avoiding any versionchange race.
  const openDb = () =>
    new Promise((resolve, reject) => {
      const req = indexedDB.open("loglett")
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })

  let db = null
  for (let i = 0; i < 50; i++) {
    try {
      const candidate = await openDb()
      if (candidate.objectStoreNames.contains("trackerEntries")) {
        db = candidate
        break
      }
      candidate.close()
    } catch {
      /* blocked by Dexie's upgrade; retry */
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  if (!db) throw new Error("Loglett DB never became ready")

  const tx = db.transaction(
    ["trackerEntries", "customTrackers", "people", "locations", "dailyLogs"],
    "readwrite"
  )
  for (const e of entries) tx.objectStore("trackerEntries").put(e)
  for (const def of defs) tx.objectStore("customTrackers").put(def)
  for (const p of people) tx.objectStore("people").put(p)
  for (const l of locations) tx.objectStore("locations").put(l)
  for (const log of dailyLogs) tx.objectStore("dailyLogs").put(log)
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
  })
  db.close()
  localStorage.setItem("loglett.profile", "Scarlett")
  localStorage.setItem("loglett.theme", "light")
})
await seeder.close()

// Start from a clean slate so old captures never linger beside new ones.
for (const f of fs.readdirSync(outDir)) fs.rmSync(path.join(outDir, f))

const page = await context.newPage()
const shot = (name) => page.screenshot({ path: path.join(outDir, name) })
const settle = () =>
  page.evaluate(() => document.fonts.ready).then(() => page.waitForTimeout(500))

// First load shows the welcome modal; dismiss it to reach the app.
await page.goto(appUrl)
await page.getByRole("dialog").waitFor()
await page.getByRole("button", { name: /start journaling/i }).click()
await page.waitForTimeout(400)

// 1. Home: month calendar with per-day snapshots.
await shot("01-home.png")

// 2. Daily canvas: journal page with stickers and mood.
await page.getByTestId("nav-daily").click()
await page.getByTestId("journal-input").waitFor()
await settle()
await shot("02-journal.png")

// 3. Tracking: work session + health + custom tracker modules.
await page
  .getByTestId("work-clock-in")
  .or(page.getByTestId("work-clock-out"))
  .first()
  .scrollIntoViewIfNeeded()
await page.waitForTimeout(400)
await shot("03-tracking.png")

// 4. Analytics charts.
await page.getByTestId("nav-analytics").click()
await page.waitForTimeout(1500) // let chart animations finish
await settle()
await shot("04-analytics.png")
await page.close()

// 5. Popup quick capture (640x400 store size).
const popupPage = await context.newPage()
await popupPage.setViewportSize({ width: 640, height: 400 })
await popupPage.goto(popupUrl)
await popupPage.getByText("Open full notebook").waitFor()
await popupPage.evaluate(() => document.fonts.ready)
await popupPage.waitForTimeout(400)
await popupPage.screenshot({ path: path.join(outDir, "05-popup.png") })
await popupPage.close()

await context.close()
fs.rmSync(userDataDir, { recursive: true, force: true })
console.log(`Wrote 5 screenshots to ${outDir}`)
