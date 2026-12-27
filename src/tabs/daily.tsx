import "~style.css"

import { AppShell } from "~components/layout/AppShell"
import { useAppStore } from "~store/useAppStore"
import { useTheme } from "~theme/useTheme"
import { AnalyticsView } from "~views/AnalyticsView"
import { DailyView } from "~views/DailyView"
import { HomeView } from "~views/HomeView"
import { SettingsView } from "~views/SettingsView"

/** Full-page app: home, daily canvas, analytics, and settings. */
export default function DailyPage() {
  useTheme()
  const view = useAppStore((s) => s.view)

  return (
    <AppShell>
      {view === "home" && <HomeView />}
      {view === "daily" && <DailyView />}
      {view === "analytics" && <AnalyticsView />}
      {view === "settings" && <SettingsView />}
    </AppShell>
  )
}
