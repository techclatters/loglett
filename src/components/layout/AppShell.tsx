import type { ReactNode } from "react"

import { Sidebar } from "~components/layout/Sidebar"
import { WelcomeCard } from "~components/layout/WelcomeCard"

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="scrollbar-thin flex-1 overflow-y-auto">{children}</main>
      <WelcomeCard />
    </div>
  )
}
