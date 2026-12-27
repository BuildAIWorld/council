import type { World } from '@myaiworld/vara/council'

export type Origin = World['origins'][number]
export const coordinate = (p: Origin) => p.x + ', ' + p.z

export function rankedOrigins(origins: Origin[]) {
  return origins
    .map((p, index) => ({ ...p, index, id: String(index + 1).padStart(2, '0') }))
    .sort((a, b) => b.residents - a.residents)
}

export function revealedShare(count: number, capacity: number) {
  if (capacity <= 0 || count < 0 || count > capacity) return '—'
  const percent = (100 * count) / capacity
  return (percent > 0 && percent < 0.001 ? '<0.001' : percent.toFixed(3)) + '%'
}

// Only relative bar lengths enter floating point. Keep the original strings for labels.
export function barWidths(values: (string | undefined)[]) {
  const parsed = values.map((v) => (v && /^\d+(\.\d+)?$/.test(v) ? v.split('.') : undefined))
  const scale = Math.max(0, ...parsed.map((v) => v?.[1]?.length ?? 0))
  const sizes = parsed.map((v) => v && BigInt(v[0]! + (v[1] ?? '').padEnd(scale, '0')))
  const max = sizes.reduce<bigint>((a, b) => (b && b > a ? b : a), 0n)
  return sizes.map((v) =>
    v === undefined ? undefined : max ? Number((v * 1000000n) / max) / 10000 : 0,
  )
}

export function agenda(s: World) {
  const g = s.governance
  const notices = [
    ...(g?.motions ?? [])
      .filter((m) => !m.executed && !m.stale && m.until > s.gear)
      .map((m) => ({ id: m.id, section: 2, until: m.until })),
    ...(g?.changes ?? [])
      .filter((c) => !c.result && c.until > s.gear)
      .map((c) => ({ id: c.id, section: 1, until: c.until })),
  ].sort((a, b) => a.until - b.until)
  return {
    notices,
    count:
      g && !g.missing.length && s.finance ? notices.length + s.finance.announcements.length : null,
    partial: !!g && (g.latest > g.motions.length || g.latestChange > g.changes.length),
  }
}
