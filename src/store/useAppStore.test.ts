import { afterEach, describe, expect, it } from "vitest"

import { todayId } from "~lib/time"
import { useAppStore } from "~store/useAppStore"

const original = useAppStore.getState()

afterEach(() => {
  useAppStore.setState({
    selectedDateId: original.selectedDateId,
    view: original.view,
    calendarMonth: original.calendarMonth
  })
})

describe("useAppStore", () => {
  it("initializes with today and the home view", () => {
    const s = useAppStore.getState()
    expect(s.selectedDateId).toBe(todayId())
    expect(s.view).toBe("home")
    expect(s.calendarMonth).toBe(todayId().slice(0, 7))
  })

  it("updates the selected date and view", () => {
    useAppStore.getState().setSelectedDateId("2026-01-15")
    useAppStore.getState().setView("analytics")
    expect(useAppStore.getState().selectedDateId).toBe("2026-01-15")
    expect(useAppStore.getState().view).toBe("analytics")
  })

  it("updates the calendar month", () => {
    useAppStore.getState().setCalendarMonth("2026-03")
    expect(useAppStore.getState().calendarMonth).toBe("2026-03")
  })
})
