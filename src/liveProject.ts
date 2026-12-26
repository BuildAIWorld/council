import type { CouncilPin as Pin } from '@myaiworld/vara/council'

declare const __councilRehearsal: boolean
export const rehearsal = typeof __councilRehearsal !== 'undefined' && __councilRehearsal
declare const __councilWorlds: Pin[]
export const worlds = typeof __councilWorlds === 'undefined' ? [] : __councilWorlds
export const liveProject =
  worlds.length > 0 &&
  typeof window !== 'undefined' &&
  ['http://127.0.0.1:5178', 'http://127.0.0.1:4178'].includes(window.location.origin)

declare const __councilManagement: boolean
export const canManage = typeof __councilManagement !== 'undefined' && __councilManagement
