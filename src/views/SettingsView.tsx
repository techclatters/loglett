import { useRef, useState } from "react"

import { Button } from "~components/ui/Button"
import { Card } from "~components/ui/Card"
import { Chip } from "~components/ui/Chip"
import { IconButton } from "~components/ui/IconButton"
import { Input } from "~components/ui/Input"
import { Modal } from "~components/ui/Modal"
import {
  MODULE_ICONS,
  MODULE_LABELS,
  MODULE_KEYS,
  type ModuleKey
} from "~constants/trackers"
import {
  createCustomTracker,
  deleteCustomTracker,
  exportBackup,
  importBackup
} from "~db/crud"
import { db } from "~db/db"
import { useCustomTrackers } from "~db/hooks"
import { downloadJson } from "~lib/export"
import { cn } from "~lib/cn"
import {
  getModuleLayout,
  moveModuleInLayout,
  setModuleLayout
} from "~lib/modules"
import { getProfileName, setProfileName } from "~lib/profile"
import { todayId } from "~lib/time"
import { useTheme } from "~theme/useTheme"

type FieldDraft = { name: string; type: "number" | "text"; unit: string }

export function SettingsView() {
  const trackers = useCustomTrackers()
  const { pref, setPref } = useTheme()
  const [trackerName, setTrackerName] = useState("")
  const [trackerIcon, setTrackerIcon] = useState("⭐")
  const [trackerFields, setTrackerFields] = useState<FieldDraft[]>([
    { name: "Value", type: "number", unit: "" }
  ])
  const [confirmClear, setConfirmClear] = useState(false)
  const restoreRef = useRef<HTMLInputElement>(null)
  const [profileName, setProfileNameState] = useState(getProfileName)
  const [profileSaved, setProfileSaved] = useState(false)
  const [moduleLayout, setModuleLayoutState] = useState<ModuleKey[]>(getModuleLayout)

  const submit = async () => {
    if (!trackerName.trim()) return
    await createCustomTracker({
      name: trackerName.trim(),
      icon: trackerIcon.trim() || "⭐",
      fields: trackerFields.filter((f) => f.name.trim())
    })
    setTrackerName("")
    setTrackerIcon("⭐")
    setTrackerFields([{ name: "Value", type: "number", unit: "" }])
  }

  const clearAll = async () => {
    await db.delete()
    location.reload()
  }

  const handleBackup = async () => {
    const json = await exportBackup()
    downloadJson(`loglett-backup-${todayId()}.json`, json)
  }

  const saveProfile = () => {
    setProfileName(profileName)
    setProfileSaved(true)
    setTimeout(() => setProfileSaved(false), 1500)
  }

  const updateModules = (next: ModuleKey[]) => {
    setModuleLayout(next)
    setModuleLayoutState(next)
  }

  const updateField = (i: number, patch: Partial<FieldDraft>) => {
    setTrackerFields((prev) =>
      prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f))
    )
  }
  const removeField = (i: number) => {
    setTrackerFields((prev) => prev.filter((_, idx) => idx !== i))
  }
  const addField = () => {
    setTrackerFields((prev) => [...prev, { name: "", type: "text", unit: "" }])
  }

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    try {
      await importBackup(await file.text())
      location.reload()
    } catch (err) {
      window.alert(`Could not restore backup: ${(err as Error).message}`)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-6 font-handwriting text-3xl font-bold">Settings</h1>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
          This journal belongs to
        </h2>
        <Card className="p-4">
          <p className="mb-3 text-sm text-muted">
            Your name is stored with backups so you always know whose log this
            is.
          </p>
          <div className="flex gap-2">
            <Input
              placeholder="Your name"
              value={profileName}
              onChange={(e) => setProfileNameState(e.target.value)}
              data-testid="profile-name"
            />
            <Button onClick={saveProfile}>
              {profileSaved ? "Saved ✓" : "Save"}
            </Button>
          </div>
        </Card>
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
          Daily view blocks
        </h2>
        <Card className="p-4">
          <p className="mb-3 text-sm text-muted">
            Choose which blocks appear on your daily page, and their order.
          </p>
          <ul className="space-y-1">
            {moduleLayout.map((key, i) => (
              <li
                key={key}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface2">
                <span className="emoji-ink">{MODULE_ICONS[key]}</span>
                <span className="flex-1 text-sm font-semibold">
                  {MODULE_LABELS[key]}
                  {key === "CUSTOM" && (
                    <span className="ml-1 text-xs font-normal text-muted">
                      (always last)
                    </span>
                  )}
                </span>
                <IconButton
                  aria-label={`Move ${MODULE_LABELS[key]} up`}
                  disabled={key === "CUSTOM" || i === 0}
                  onClick={() =>
                    updateModules(moveModuleInLayout(moduleLayout, key, -1))
                  }>
                  ↑
                </IconButton>
                <IconButton
                  aria-label={`Move ${MODULE_LABELS[key]} down`}
                  disabled={key === "CUSTOM" || i === moduleLayout.length - 1}
                  onClick={() =>
                    updateModules(moveModuleInLayout(moduleLayout, key, 1))
                  }>
                  ↓
                </IconButton>
                <IconButton
                  aria-label={`Hide ${MODULE_LABELS[key]}`}
                  onClick={() =>
                    updateModules(moduleLayout.filter((k) => k !== key))
                  }>
                  ✕
                </IconButton>
              </li>
            ))}
          </ul>

          {MODULE_KEYS.filter((k) => !moduleLayout.includes(k)).length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-2 text-xs font-semibold text-muted">
                Hidden blocks
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MODULE_KEYS.filter((k) => !moduleLayout.includes(k)).map(
                  (key) => (
                    <Chip
                      key={key}
                      onClick={() => updateModules([...moduleLayout, key])}>
                      ＋ {MODULE_LABELS[key]}
                    </Chip>
                  )
                )}
              </div>
            </div>
          )}
        </Card>
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
          Custom trackers
        </h2>
        <Card className="p-4">
          {trackers.length === 0 ? (
            <p className="mb-3 text-sm text-muted">
              No custom trackers yet. Add one to log spending, water, steps…
            </p>
          ) : (
            <ul className="mb-4 divide-y divide-line">
              {trackers.map((t) => (
                <li key={t.id} className="flex items-center gap-2 py-2">
                  <span aria-hidden>{t.icon}</span>
                  <span className="flex-1 text-sm font-semibold">{t.name}</span>
                  <span className="text-xs text-muted">
                    {t.fields.map((f) => f.name).join(" · ")}
                  </span>
                  <IconButton
                    aria-label={`Delete ${t.name}`}
                    onClick={() => void deleteCustomTracker(t.id)}>
                    🗑️
                  </IconButton>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-lg border border-line bg-surface2/40 p-3">
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Name (e.g. Spending)"
                value={trackerName}
                onChange={(e) => setTrackerName(e.target.value)}
                data-testid="tracker-name"
              />
              <Input
                placeholder="Icon (emoji)"
                value={trackerIcon}
                onChange={(e) => setTrackerIcon(e.target.value)}
              />
            </div>

            <div className="mt-3 space-y-2">
              <p className="text-xs font-semibold text-muted">
                Fields (columns)
              </p>
              {trackerFields.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="Field name (e.g. Amount)"
                    value={f.name}
                    onChange={(e) => updateField(i, { name: e.target.value })}
                  />
                  <select
                    value={f.type}
                    onChange={(e) =>
                      updateField(i, {
                        type: e.target.value as "number" | "text"
                      })
                    }
                    className="h-10 w-24 shrink-0 rounded-lg border border-line bg-surface px-2 text-sm text-ink">
                    <option value="number">number</option>
                    <option value="text">text</option>
                  </select>
                  <Input
                    placeholder="Unit"
                    value={f.unit}
                    onChange={(e) => updateField(i, { unit: e.target.value })}
                    className="w-20 shrink-0"
                  />
                  <IconButton
                    aria-label={`Remove field ${i + 1}`}
                    disabled={trackerFields.length === 1}
                    onClick={() => removeField(i)}>
                    ✕
                  </IconButton>
                </div>
              ))}
              <Button size="sm" variant="ghost" onClick={addField}>
                ＋ Add field
              </Button>
            </div>

            <Button
              className="mt-2"
              onClick={submit}
              disabled={!trackerName.trim()}
              data-testid="add-tracker">
              Add tracker
            </Button>
          </div>
        </Card>
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
          Backup & data
        </h2>
        <Card className="p-4">
          <p className="mb-3 text-sm text-muted">
            Everything lives in this browser's IndexedDB. Download a backup so
            you never lose your days if Chrome's storage is ever cleared.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleBackup}>
              ⬇ Backup (JSON)
            </Button>
            <Button variant="outline" onClick={() => restoreRef.current?.click()}>
              ⬆ Restore backup
            </Button>
            <input
              ref={restoreRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleRestore}
            />
            <Button variant="danger" onClick={() => setConfirmClear(true)}>
              Clear all data
            </Button>
          </div>
        </Card>
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
          Appearance
        </h2>
        <Card className="flex gap-2 p-4">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setPref(t)}
              className={cn(
                "flex-1 rounded-lg border px-3 py-2 text-sm font-semibold capitalize transition-colors",
                pref === t
                  ? "border-accent bg-accentsoft text-accent"
                  : "border-line text-muted hover:text-ink"
              )}>
              {t === "light" ? "☀️ Light" : t === "dark" ? "🌙 Dark" : "🖥️ System"}
            </button>
          ))}
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
          About
        </h2>
        <Card className="p-4 text-sm text-muted">
          <p className="font-handwriting text-xl text-ink">Loglett v0.0.1</p>
          <p className="mt-1">
            A cozy, local-first junk book for your days. Your data never leaves
            this browser.
          </p>
        </Card>
      </section>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all data?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={clearAll}>
              Delete everything
            </Button>
          </>
        }>
        <p className="text-sm text-muted">
          This permanently deletes all journals, trackers and entries from this
          browser. Consider downloading a backup first.
        </p>
      </Modal>
    </div>
  )
}
