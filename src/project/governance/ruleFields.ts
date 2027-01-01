import type { View } from '../session/view'
import { fees, periods, fields } from './parameters'

export type RuleAction = 'scheduleRules' | 'scheduleLimits' | 'proposeLimits'
export function isRuleAction(a?: string | null): a is RuleAction {
  return a === 'scheduleRules' || a === 'scheduleLimits' || a === 'proposeLimits'
}
export const units = ['perCell', 'perEntry', 'perPerson', 'perCell', 'stepUnit'] as const
export type Parameter = {
  name: string
  label: string
  value: string
  unit: string
  min?: number
  max?: number
  kind: 'price' | 'burn' | 'count'
}
export function percent(bps?: number) {
  if (bps === undefined) return ''
  return (
    String(Math.trunc(bps / 100)) +
    (bps % 100
      ? '.' +
        String(bps % 100)
          .padStart(2, '0')
          .replace(/0$/, '')
      : '')
  )
}
export function basisPoints(raw: string) {
  if (!/^(0|[1-9]\d{0,2})(\.\d{1,2})?$/.test(raw)) return
  const [n, f = ''] = raw.split('.')
  const b = Number(n) * 100 + Number(f.padEnd(2, '0'))
  return b <= 10000 ? b : undefined
}
export function decimal(value: string) {
  return value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value
}
export function validField(field: Parameter, raw: string) {
  if (field.kind === 'price') {
    const places = field.name === 'travel' ? 11 : 12
    const v = decimal(raw)
    return (
      /^(0|[1-9]\d{0,6})(\.\d{1,12})?$/.test(raw) &&
      (v === '1000000' || Number(v.split('.')[0]) < 1000000) &&
      (v.split('.')[1]?.length ?? 0) <= places
    )
  }
  if (field.kind === 'burn') return basisPoints(raw) !== undefined
  return /^[1-9]\d{0,9}$/.test(raw) &&
    Number(raw) >= (field.min ?? 1) && Number(raw) <= (field.max ?? 0xffffffff)
}
export function parameters({ s, l, m }: View, action: RuleAction): Parameter[] {
  const limits = s.limits
  if (action !== 'scheduleRules')
    return limits
      ? fields.map(([name, key], i) => ({
          name,
          label: l(key),
          value: String(limits.current.values[name]),
          unit: l(units[i]!),
          max: limits.hard[name],
          kind: 'count',
        }))
      : []
  const r = s.rules
  return [
    ...fees.map((name): Parameter => ({
      name,
      label: m(name),
      unit: 'TVARA',
      value: r[name] ?? '',
      kind: 'price',
    })),
    ...fees.map((name, i): Parameter => ({
      name: name + 'Burn',
      label: m(name) + ' · ' + m('burn'),
      value: percent(r.burns?.[i]),
      unit: '%',
      kind: 'burn',
    })),
    ...periods.map((name, i): Parameter => ({
      name,
      label: m(name),
      value: r.windows?.[i]?.toString() ?? '',
      min: name === 'observation' ? 2 : 1,
      unit: 'Gear',
      kind: 'count',
    })),
  ]
}
export function earliestLimit({ s }: View, action: RuleAction) {
  return (
    s.gear +
    (s.limitNotice ?? 0) +
    (action === 'proposeLimits' ? (s.governance?.voting?.notice ?? 0) : 0) +
    1
  )
}
export function blockedReason(view: View, action: RuleAction) {
  const { s, l, m, permissions, writable, params } = view
  const rules = action === 'scheduleRules'
  if (!writable) return params.has('at') ? l('archived') : l('readOnlyWorld')
  if (rules && s.governance?.stage !== 1) return m('requires') + ' G1'
  if (rules ? s.rules.next : s.limits?.next) return l('untilActive')
  if (
    !s.governance ||
    s.governance.missing.length ||
    (rules
      ? !s.capabilities?.scheduleRules || !s.rules.notice || s.rules.next !== null
      : !s.limits || !s.limitNotice || (action === 'proposeLimits' && !s.governance.voting)) ||
    parameters(view, action).some((p) => !validField(p, p.value))
  )
    return l('unverified')
  const tracking = view.tracking?.[rules ? 'rules' : 'limits']
  const previous = tracking?.preview.intent
  if (
    tracking &&
    !tracking.receipt &&
    (rules
      ? previous?.rules?.parent === s.rules.version
      : previous?.limits?.parent === s.limits?.current.version)
  )
    return l('unsure')
  if (!permissions) return l('walletHint')
  if (!permissions.actions.includes(action))
    return action === 'proposeLimits' ? l('unavailableAction') : m('requires') + ' G1'
  return ''
}
