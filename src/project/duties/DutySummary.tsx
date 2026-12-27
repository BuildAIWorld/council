import { Link } from 'react-router-dom'
import type { View } from '../session/view'

type Roles = NonNullable<View['permissions']>
export function dutyNames({ l, m }: View, { tech, lead, finance, veto, elected, vault }: Roles) {
  return [
    tech && l('technical'),
    lead && 'G1',
    finance && l('control'),
    veto && l('veto'),
    elected && 'G2',
    vault && m('vault'),
  ].filter((value): value is string => typeof value === 'string')
}

export function DutySummary({
  view,
  roles,
  onFollow,
}: {
  view: View
  roles: Roles
  onFollow?: () => void
}) {
  const { l, link, s } = view
  const { review, changes, financialPending } = roles
  const names = dutyNames(view, roles)
  const g = s.governance
  const complete = !!g && !g.missing.length && !!s.finance
  return (
    <>
      <h3>{names.join(' / ') || (complete ? l('guest') : l('unverified'))}</h3>
      <p>
        {l('agendaCount')} · {complete ? review.length + changes.length + financialPending : '—'}
      </p>
      {financialPending > 0 && (
        <Link className="record" onClick={onFollow} to={link(3, { tab: 'proxy' })}>
          {l('control')} · {financialPending}
        </Link>
      )}
      {review.map((row) => (
        <Link className="record" key={row.id} onClick={onFollow} to={link(2, { id: row.id })}>
          {l('motions')} #{row.id}
        </Link>
      ))}
      {changes.map((c) => (
        <Link className="record" key={c.id} onClick={onFollow} to={link(1, { id: c.id })}>
          {l('history')} #{c.id}
        </Link>
      ))}
    </>
  )
}
