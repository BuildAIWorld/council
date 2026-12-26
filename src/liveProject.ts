import { councilTarget } from '@myaiworld/vara/council'
import type { NetworkSelection } from '@myaiworld/vara/networks'

export const selection: NetworkSelection = { environment: import.meta.env?.VARA_NETWORK }

function localTarget() {
  if (import.meta.env?.MODE !== 'council' || typeof window === 'undefined') return
  try {
    return councilTarget(selection)
  } catch (error) {
    if (!(error instanceof Error && error.message === 'LOCAL_ONLY')) throw error
  }
}

export const target = localTarget()
export const liveProject = !!target
