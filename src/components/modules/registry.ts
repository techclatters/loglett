import type { ComponentType } from "react"

import { AlbumModule } from "~components/modules/AlbumModule"
import { CustomModule } from "~components/modules/CustomModule"
import { HealthModule } from "~components/modules/HealthModule"
import { JournalModule } from "~components/modules/JournalModule"
import { LocationsModule } from "~components/modules/LocationsModule"
import type { ModuleProps } from "~components/modules/ModuleShell"
import { MoodModule } from "~components/modules/MoodModule"
import { PeopleModule } from "~components/modules/PeopleModule"
import { WorkModule } from "~components/modules/WorkModule"
import type { ModuleKey } from "~constants/trackers"

/** Pluggable module registry — add a module here to extend the canvas. */
export const MODULE_COMPONENTS: Record<ModuleKey, ComponentType<ModuleProps>> = {
  JOURNAL: JournalModule,
  WORK: WorkModule,
  MOOD: MoodModule,
  HEALTH: HealthModule,
  CUSTOM: CustomModule,
  PEOPLE: PeopleModule,
  LOCATIONS: LocationsModule,
  ALBUM: AlbumModule
}
