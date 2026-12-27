import { useTheme } from "~theme/useTheme"

const META = {
  light: { icon: "☀️", next: "dark" as const },
  dark: { icon: "🌙", next: "system" as const },
  system: { icon: "🖥️", next: "light" as const }
}

/** Cycles light → dark → system. */
export function ThemeToggle() {
  const { pref, setPref } = useTheme()
  const meta = META[pref]

  return (
    <button
      onClick={() => setPref(meta.next)}
      data-testid="theme-toggle"
      title={`Theme: ${pref} (click to switch)`}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-surface2 hover:text-ink">
      <span>{meta.icon}</span>
      <span className="capitalize">{pref}</span>
    </button>
  )
}
