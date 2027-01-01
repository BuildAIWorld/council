import type { Intent, Motion, Preview, World } from '@myaiworld/vara/council'

// The public tables, editable fields and review diff share the same ordering.
export const fees = ['explore', 'buy', 'birth', 'transfer', 'travel'] as const
export const periods = ['priority', 'window', 'ttl', 'cooldown', 'proof', 'observation', 'grace'] as const
export function baseline(r: World['rules']) {
  return {
    prices: fees.map((key) => r[key]),
    burns: r.burns ?? [],
    windows: r.windows ?? [undefined, r.window],
  }
}
type Status = NonNullable<World['limits']>
export type Version = Status['current']
export const fields = [
  ['survey', 'perResident'],
  ['entries', 'perRound'],
  ['players', 'participants'],
  ['buy', 'perOrder'],
  ['steps', 'perTrip'],
] as const

// A governance dispatch alone does not prove that World accepted the schedule.
export function limitState(
  m: Motion,
  row: Version | null | undefined,
  gear: number,
  activeVersion?: number,
) {
  const p = m.limits
  if (
    !p ||
    !row ||
    row.version !== p.parent + 1 ||
    row.decision !== m.digest ||
    row.start !== p.start ||
    fields.some(([name]) => row.values[name] !== p.values[name])
  )
    return 'dispatch'
  if (activeVersion !== undefined && activeVersion > row.version) return 'priorLimits'
  return row.start > gear ? 'waitingLimits' : 'active'
}

// The SDK returns a schedule in the motion for ballots and as direct evidence for reviews.
export function previewLimits(preview?: Preview): Intent['limits'] {
  if (preview?.intent?.limits) return preview.intent.limits
  const e = preview?.details?.evidence
  if (!e) return
  const m = 'motion' in e ? e.motion : e
  if (!m || typeof m !== 'object' || !('limits' in m)) return
  const value = m.limits
  if (
    value &&
    typeof value === 'object' &&
    'parent' in value &&
    'values' in value &&
    'start' in value
  )
    return value as NonNullable<Intent['limits']>
}
