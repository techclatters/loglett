import { createContext, useContext } from "react"

import type { ModuleKey } from "~constants/trackers"

export interface ModuleDnD {
  dragging: ModuleKey | null
  beginDrag: (key: ModuleKey) => void
  endDrag: () => void
}

export const ModuleDnDContext = createContext<ModuleDnD | null>(null)

export function useModuleDnD(): ModuleDnD | null {
  return useContext(ModuleDnDContext)
}
