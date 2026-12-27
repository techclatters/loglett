# Loglett 📔

A cozy, local-first Chrome extension for tracking daily life, work, mood, and
health — a digital "junk book" that combines the warmth of a paper notebook
with the power of a tracker.

Built with **Plasmo + React 18 + TypeScript (strict) + Tailwind + Dexie + Zustand**.

## Features

- **Home page** — the month's calendar with a brief snapshot of each day (mood, entry count, work time).
- **Timezone-aware calendar** (local timezone) with activity dots.
- **Unified daily canvas** aggregating pluggable entry modules:
  - **Journal** — free-text diary (handwriting font, lined paper) with pasted stickers + photos.
  - **Mood / Vibe** — 0.1-granularity slider (nearest-integer emoji, 🤔 when unset) + balanced tag chips + custom tags.
  - **People** — log who you spent the day with (add names, toggle presence).
  - **Locations** — log where you went (add places, toggle visits).
  - **Work / Time** — clock-in/out, breaks, and accurate net-hour math.
  - **Health** — categorized logging (weightlifting, cardio, yoga, …) with duration/intensity.
  - **Custom** — multi-field trackers: number or free-text columns (e.g. Spending with amount + type + category).
  - **Album** — a compact thumbnail overview of your photos.
- **Junk-book personalization** — drag modules to reorder; paste emoji stickers and instant-camera photo prints onto the journal and drag them around freely (photos are downscaled + compressed on upload); insert emoji inline into your writing.
- **Configurable blocks** — choose which blocks appear on your daily page and their order (Settings → Daily view blocks); Custom always stays last.
- **Analytics** — WTD / MTD / YTD / All-Time charts (Recharts) for every block type you have entries for: work, mood, health, people, locations, journal, and custom trackers.
- **Export** — daily page → PDF (jspdf + html2canvas), self-contained HTML, or Markdown/text — with an explicit light/dark theme choice per export.
- **Backup & restore** — download/restore all data **and settings** (profile name, theme, module layout) as JSON, so you never lose it if Chrome storage is cleared.
- **Cross-tab sync** — the popup and full page share the same IndexedDB and sync live; if a journal is edited in another window while you're typing, you're warned and can **merge (3-way)**, keep your version, or adopt the latest (no silent data loss).
- **Ownership** — set "whose log this is" (a profile name) so backups and imports are clearly attributed.
- **Auto-save** — everything persists immediately to IndexedDB, with a visible "✓ Auto-saved" indicator.
- **Cozy Paper theme** — light (warm cream) + dark (warm slate) modes, `Caveat` + `Nunito` fonts.
- **Local-first** — everything lives in IndexedDB (Dexie); no accounts, no network.

## Quick start

```bash
npm install
npm run dev        # Plasmo dev server (load ./build/chrome-mv3-dev via chrome://extensions)
npm run build      # production build → ./build/chrome-mv3-prod
npm run package    # zips the extension for distribution
```

To load in Chrome: open `chrome://extensions`, enable **Developer mode**,
**Load unpacked**, and select `build/chrome-mv3-dev` (after `npm run dev`) or
`build/chrome-mv3-prod` (after `npm run build`).

The toolbar icon opens a quick-capture popup; **"Open full notebook"** opens the
full app (daily canvas + analytics + settings).

## Scripts

| Command               | Purpose                                                    |
| --------------------- | ---------------------------------------------------------- |
| `npm run dev`         | Development server with HMR                                |
| `npm run build`       | Production build                                           |
| `npm run package`     | Package a distributable zip                                |
| `npm test`            | Run unit + integration tests (Vitest)                      |
| `npm run coverage`    | Test coverage report (`src/lib`, `src/db`, …)              |
| `npm run test:e2e`    | Playwright E2E (builds, then drives Chromium)              |
| `npm run lint`        | ESLint (flat config, strict)                               |
| `npm run format`      | Prettier                                                   |
| `npm run screenshots` | Generate Chrome Web Store screenshots into `store-assets/` |
| `npm run promo-tile`  | Generate the 440×280 store promo tile                      |

## Architecture

```
src/
  constants/       Tracker types, mood tags, health categories (no magic strings)
  db/              Dexie schema + CRUD utilities + reactive hooks
  lib/             Pure logic: time (date-fns), work math, aggregation, export, cn
  store/           Zustand UI state
  theme/           Light/dark theme engine (CSS variables)
  components/
    ui/            Reusable primitives (Button, Card, Input, Modal, Chip, …)
    layout/        AppShell, Sidebar, CalendarNav, ThemeToggle, WelcomeCard
    modules/       Pluggable entry modules (Journal, Work, Mood, Health, Custom)
  views/           DailyView, AnalyticsView, SettingsView, StickerLayer
  popup.tsx        Quick-capture popup
  tabs/daily.tsx   Full-page app entry
```

### Data model (Dexie / IndexedDB)

- `dailyLogs` (`id` = `YYYY-MM-DD`) — per-day theme/layout/decorations (stickers + photos) + monthly summary.
- `trackerEntries` — every tracked event, indexed by `[type+dateId]` for fast date-range aggregations.
- `customTrackers` — user-defined tracker definitions.
- `people` — names logged in the People module.
- `customMoodTags` — user-added mood tags.
- `monthlyLogs` — reflective monthly summaries.

## Testing strategy

- **Unit (100% on pure logic):** `src/lib/workMath.test.ts`, `src/lib/time.test.ts`,
  `src/lib/aggregation.test.ts`, `src/lib/export.test.ts`, `src/lib/cn.test.ts`.
- **Integration:** `src/db/crud.test.ts` runs against real Dexie logic backed by
  `fake-indexeddb`; `src/db/hooks.test.tsx` exercises the reactive hooks.
- **Theme/store:** `src/theme/*.test.*`, `src/store/useAppStore.test.ts`.

Coverage (`npm run coverage`) targets all non-UI source (`src/lib`, `src/db`,
`src/constants`, `src/theme`, `src/store`) — currently **100% lines/statements
and functions** (95 tests).

**Playwright E2E** (`npm run test:e2e`) launches a real Chromium with the built
extension loaded (`--load-extension`) via a persistent context and drives the
real rendered UI — journal/mood/work flows, theme toggle, custom trackers, and
the popup. The `background.ts` service worker exists both as a future hook and
so the tests can discover the extension id. Requires a one-time
`npx playwright install chromium`.

## Notes

- The extension requests **no permissions** — it is fully local.
- Fonts (Caveat + Nunito) are **self-hosted** in `src/fonts/` (OFL-licensed,
  latin subset) — the extension makes zero network requests.
- Google Docs export is the future OAuth seam; the plain-text builder
  (`src/lib/export.ts`) is the current, dependency-free path.

## Publishing to the Chrome Web Store

Checklist for the first release:

1. `npm run build` → upload `build/chrome-mv3-prod` (or the zip from
   `npm run package`) to the [developer dashboard](https://chrome.google.com/webstore/devconsole).
2. **Icon**: `assets/icon.png` (128×128 is generated from the 512×512 source
   at build time by Plasmo).
3. **Promo tile**: `assets/promo-tile.png` (440×280) — regenerate with
   `npm run promo-tile`.
4. **Screenshots**: run `npm run screenshots` (requires
   `npx playwright install chromium` once); it seeds demo data and captures
   `store-assets/01…06` at store sizes.
5. **Privacy policy**: host [`PRIVACY.md`](./PRIVACY.md) anywhere public
   (e.g. a GitHub Pages site or this repo's raw URL) and paste the link in
   the dashboard.
6. **Data safety form**: answer "Does your item collect or transmit user
   data?" → **No** for every category; the extension has no network access,
   no permissions, and stores everything locally.
7. Single purpose: "A local-first daily journal and life tracker."

## Roadmap / future-proofing

Architecture supports future OAuth/API integrations (Google Fit, Apple Health
parsing, Gmail receipt parsing) behind the `src/lib/export.ts` seam and the
pluggable module registry (`src/components/modules/registry.ts`).
