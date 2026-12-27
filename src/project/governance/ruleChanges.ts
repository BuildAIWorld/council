import { useQuery } from '@tanstack/react-query'
import type { RuleComparison, RuleVersion } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { fields, type Version } from './parameters'
import { parameters, percent } from './ruleFields'

export type Group = 'limits' | 'rules'
export const groups = ['limits', 'rules'] as const
export const title = (group: Group) => (group === 'limits' ? 'runLimits' : 'feeTime')
export type Change = {
  version: number
  state: RuleComparison['state'] | 'loading' | 'error'
  start?: number
  before?: string[]
  after?: string[]
  count?: number
  record?: Version
  comparison?: RuleComparison
}
export const states = {
  waiting: 'waitingLimits',
  checking: 'checkActive',
  active: 'active',
  historical: 'priorLimits',
  missing: 'missingRecord',
  conflict: 'ledgerConflict',
  loading: 'checkRecord',
  error: 'error',
} as const
export function problem(change?: Change) {
  return change && ['missing', 'conflict', 'error'].includes(change.state)
}
export function initialGroup({ s }: View, fees?: Change): Group {
  if (!s.limits) return 'limits'
  if (problem(fees) || s.capabilities?.reason === 'WORLD_RULES') return 'rules'
  return s.rules.next && (!s.limits.next || s.rules.next < s.limits.next.start) ? 'rules' : 'limits'
}
export function current({ s }: View, group: Group) {
  return group === 'rules' ? s.rules.version : s.limits?.current.version
}
export function pending({ s }: View, group: Group) {
  return group === 'rules' ? s.rules.next : s.limits?.next?.start
}
export function actionFor({ s }: View, group: Group) {
  return group === 'rules'
    ? 'scheduleRules'
    : s.governance?.stage === 1
      ? 'scheduleLimits'
      : 'proposeLimits'
}

function limitValues(row: Version) {
  return fields.map(([key]) => String(row.values[key]))
}
export function limitChange(
  view: View,
  version: number,
  record?: Version | null,
  previous?: Version | null,
): Change {
  if (!record || record.version !== version) return { version, state: 'missing' }
  const { start } = record
  const active = view.s.limits!.current.version
  const state =
    version < active
      ? 'historical'
      : version === active
        ? 'active'
        : view.s.gear < start
          ? 'waiting'
          : 'checking'
  const before = previous?.version === version - 1 ? limitValues(previous) : undefined
  const after = limitValues(record)
  const count = before?.filter((v, i) => v !== after[i]).length
  return { version, start, state, record, before, after, count }
}
function feeValues(row: RuleVersion) {
  return [...row.prices, ...row.burns.map(percent), ...row.windows.map(String)]
}
export function feeChange({ s }: View, version: number, comparison: RuleComparison): Change {
  const { target, previous, state } = comparison
  if (comparison.at !== s.hash || comparison.gear !== s.gear || comparison.version !== version)
    return { version, state: 'error' }
  const start = version > s.rules.version ? (s.rules.next ?? undefined) : target?.start
  const data = { version, comparison, start }
  if (state === 'missing' || state === 'conflict') return { ...data, state }
  const live = comparison.ledgers[0]?.current
  if (
    !target ||
    !live ||
    live.version !== s.rules.version ||
    live.digest !== s.rules.digest ||
    target.start !== start ||
    s.capabilities?.reason === 'WORLD_RULES'
  )
    return { ...data, state: 'conflict' }
  return {
    ...data,
    state,
    before: previous ? feeValues(previous) : undefined,
    after: feeValues(target),
    count: comparison.changes?.length,
  }
}

// Local World rows already belong to this snapshot. Only fetch missing history on demand.
export function useChange(view: View, group: Group, version?: number) {
  const { client, pin, s } = view
  const limits = s.limits
  const local = (id: number) => [limits?.next, limits?.current].find((r) => r?.version === id)
  const immediate =
    group === 'limits' && version && local(version) && (version === 1 || local(version - 1))
      ? limitChange(view, version, local(version), local(version - 1))
      : undefined
  const query = useQuery({
    queryKey: ['rule-change', pin.root.origin, s.hash, group, version],
    enabled: !!version && !immediate && !view.disconnected,
    staleTime: Infinity,
    retry: false,
    queryFn: async (): Promise<Change> => {
      if (!version) throw Error('VERSION')
      if (group === 'rules') {
        if (!client.ruleComparison) throw Error('UNAVAILABLE')
        return feeChange(view, version, await client.ruleComparison(s.hash, version))
      }
      if (!limits || !client.limitVersion) throw Error('UNAVAILABLE')
      const read = async (id: number) => local(id) ?? client.limitVersion!(s.hash, id)
      const [record, previous] = await Promise.all([
        read(version),
        version > 1 ? read(version - 1).catch(() => null) : null,
      ])
      return limitChange(view, version, record, previous)
    },
  })
  const change: Change | undefined = version
    ? (immediate ??
      query.data ?? {
        version,
        state: view.disconnected || query.isError ? 'error' : 'loading',
      })
    : undefined
  return {
    change,
    retry: () => {
      if (version && !immediate && !view.disconnected) void query.refetch()
      view.refresh?.()
    },
  }
}

export function changeRows(view: View, group: Group, change?: Change) {
  return parameters(view, actionFor(view, group)).map((field, i) => {
    const before = change?.before?.[i]
    const after = change?.after?.[i]
    return {
      field,
      before,
      after,
      changed: before !== undefined && after !== undefined && before !== after,
    }
  })
}
