import { onTestFinished, vi } from 'vitest'

/** Keep October 2026 fixtures in the current year without changing async timers. */
export function useOctober2026() {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 20, 12) })
  onTestFinished(() => {
    vi.useRealTimers()
  })
}
