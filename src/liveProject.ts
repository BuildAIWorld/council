import type { Pin } from './councilTypes'

declare const __councilWorlds: Pin[]
export const worlds = typeof __councilWorlds === 'undefined' ? [] : __councilWorlds
export const liveProject =
  worlds.length > 0 &&
  typeof window !== 'undefined' &&
  ['http://127.0.0.1:5178', 'http://127.0.0.1:4178'].includes(window.location.origin)
