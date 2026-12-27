import { CalendarNav } from "~components/layout/CalendarNav"
import { ThemeToggle } from "~components/layout/ThemeToggle"
import { cn } from "~lib/cn"
import { useAppStore, type View } from "~store/useAppStore"

const NAV: Array<{ key: View; icon: string; label: string }> = [
  { key: "home", icon: "🏠", label: "Home" },
  { key: "daily", icon: "📖", label: "Daily" },
  { key: "analytics", icon: "📊", label: "Analytics" },
  { key: "settings", icon: "⚙️", label: "Settings" }
]

export function Sidebar() {
  const view = useAppStore((s) => s.view)
  const setView = useAppStore((s) => s.setView)

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-line bg-surface/60 p-4">
      <button
        onClick={() => setView("home")}
        data-testid="logo-home"
        className="mb-6 flex items-center gap-2 px-1 text-left">
        <span className="text-2xl" aria-hidden>
          📔
        </span>
        <span className="font-handwriting text-2xl font-bold">Loglett</span>
      </button>

      <nav className="space-y-1">
        {NAV.map((item) => (
          <button
            key={item.key}
            onClick={() => setView(item.key)}
            data-testid={`nav-${item.key}`}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              view === item.key
                ? "bg-accentsoft text-accent"
                : "text-muted hover:bg-surface2 hover:text-ink"
            )}>
            <span aria-hidden>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-5 border-t border-line pt-4">
        <CalendarNav />
      </div>

      <div className="mt-auto border-t border-line pt-2">
        <ThemeToggle />
      </div>
    </aside>
  )
}
