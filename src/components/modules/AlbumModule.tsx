import { DecorationItem } from "~components/modules/Decoration"
import { ModuleShell, type ModuleProps } from "~components/modules/ModuleShell"
import { useDailyLog } from "~db/hooks"

/** A junk-journal thumbnail overview of the day's photos (add them in the Journal). */
export function AlbumModule({ dateId }: ModuleProps) {
  const log = useDailyLog(dateId)
  const photos = (log?.themeConfig.decorations ?? []).filter(
    (d) => d.kind === "photo"
  )

  return (
    <ModuleShell moduleType="ALBUM" icon="📷" title="Album">
      {photos.length === 0 ? (
        <p className="text-sm text-muted">
          No photos yet — add one from the Journal section to see it here. 📸
        </p>
      ) : (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
          {photos.map((d) => (
            <DecorationItem key={d.id} item={d} size={64} />
          ))}
        </div>
      )}
    </ModuleShell>
  )
}
