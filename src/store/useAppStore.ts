import { create } from "zustand"

import { todayId } from "~lib/time"

export type View = "home" | "daily" | "analytics" | "settings"

interface AppState {
  /** Selected day (as `YYYY-MM-DD`) for the daily canvas. */
  selectedDateId: string
  /** Active top-level view. */
  view: View
  /** Month shown in the calendar sidebar (as `YYYY-MM`). */
  calendarMonth: string
  setSelectedDateId: (id: string) => void
  setView: (view: View) => void
  setCalendarMonth: (month: string) => void
}

export const useAppStore = create<AppState>((set) => ({
  selectedDateId: todayId(),
  view: "home",
  calendarMonth: todayId().slice(0, 7),
  setSelectedDateId: (selectedDateId) => set({ selectedDateId }),
  setView: (view) => set({ view }),
  setCalendarMonth: (calendarMonth) => set({ calendarMonth })
}))
