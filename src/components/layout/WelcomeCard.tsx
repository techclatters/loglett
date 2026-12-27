import { useState } from "react"

import { Button } from "~components/ui/Button"
import { Input } from "~components/ui/Input"
import { Modal } from "~components/ui/Modal"
import { setProfileName } from "~lib/profile"
import { isWelcomeSeen, markWelcomeSeen } from "~lib/welcome"

const FEATURES: { icon: string; label: string; text: string }[] = [
  { icon: "✍️", label: "Journal", text: "Write in a cozy handwriting font" },
  { icon: "🌤️", label: "Mood", text: "Track your vibe with sliders and tags" },
  { icon: "⏱️", label: "Work & health", text: "Log hours, breaks, and habits" },
  {
    icon: "🔒",
    label: "100% local",
    text: "No accounts, no network, no tracking"
  }
]

/** First-run welcome: a short tour, an optional name, then out of the way. */
export function WelcomeCard() {
  const [open, setOpen] = useState(() => !isWelcomeSeen())
  const [name, setName] = useState("")

  const dismiss = () => {
    if (name.trim()) setProfileName(name)
    markWelcomeSeen()
    setOpen(false)
  }

  if (!open) return null

  return (
    <Modal open={open} onClose={dismiss} title="Welcome to your junk book 📔">
      <p className="mb-4 text-sm text-muted">
        A private notebook for daily life — journal, mood, work time, health,
        and anything else you want to keep track of.
      </p>
      <ul className="mb-4 space-y-2">
        {FEATURES.map((f) => (
          <li key={f.label} className="flex items-center gap-3 text-sm">
            <span className="emoji-ink text-xl" aria-hidden>
              {f.icon}
            </span>
            <span>
              <span className="font-bold">{f.label}</span>
              <span className="text-muted"> — {f.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">
        Your name (optional)
      </label>
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Who's this junk book for?"
        data-testid="welcome-name"
      />
      <div className="mt-5 flex justify-end">
        <Button onClick={dismiss}>Start journaling ✍️</Button>
      </div>
    </Modal>
  )
}
