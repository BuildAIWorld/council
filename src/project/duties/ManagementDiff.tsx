import { ledgerOptions } from '@myaiworld/vara/council'
import type { Intent, Preview } from '@myaiworld/vara/council'
import type { ManagementCopy } from './managementCopy'
import { fields, previewLimits, fees, periods, baseline } from '../governance/parameters'
import { Facts } from '@/project/ui/Facts'
import type { View } from '@/project/session/view'
export function ManagementDiff({
  terms,
  preview,
  m,
  view: { l, s },
}: {
  terms: Intent
  preview: Preview
  m: ManagementCopy
  view: View
}) {
  const evidence = preview.details?.evidence ?? {}
  const changes: [string, string][] = []
  if (preview.attached && preview.attached !== '0')
    changes.push([m('attached'), preview.attached + ' TVARA'])
  if (terms.payer) changes.push([l('payer'), terms.payer], ['Nonce', terms.nonce!])
  if (terms.ledger)
    changes.push([
      m('ledgerRole'),
      ledgerOptions().find((o) => o.role === terms.ledger)?.label ?? '—',
    ])
  if (terms.point) changes.push(['X, Z', `${terms.point.x}, ${terms.point.z}`])
  if (terms.index !== undefined)
    changes.push(
      [m('payIndex'), String(terms.index)],
      [l('target'), evidence.recipient ?? '—'],
      ['TVARA', evidence.amount ?? '—'],
    )
  if (terms.hash) changes.push([m('proposal'), terms.hash])
  if (terms.delay !== undefined) changes.push([m('delay'), String(terms.delay)])
  if (terms.token) changes.push([m('token'), terms.token], [m('version'), terms.version!])
  if (evidence.round !== undefined) changes.push([m('round'), String(evidence.round)])
  if (evidence.digest && terms.action === 'voteMotion')
    changes.push([m('proposal'), evidence.digest])
  if (evidence.hold)
    changes.push([m('hold'), String(evidence.hold)], ['TVARA', evidence.bond ?? '—'])
  if (evidence.vault)
    changes.push(
      [m('vault'), evidence.vault.finance],
      [l('spendable'), evidence.vault.available + ' TVARA'],
    )
  if (evidence.order)
    changes.push(['TVARA', evidence.burnValue ?? '—'], [l('earliest'), 'Gear ' + evidence.order[2]])
  const schedule = terms.limits ?? previewLimits(preview)
  if (schedule && s.limits) {
    changes.push(
      [m('parent'), 'v' + schedule.parent + ' → v' + (schedule.parent + 1)],
      [m('start'), 'Gear ' + schedule.start],
    )
    for (const [name, key] of fields)
      changes.push([l(key), s.limits.current.values[name] + ' → ' + schedule.values[name]])
  }
  if (terms.rules && evidence.rules) {
    const rules = terms.rules
    const old = baseline(evidence.rules)
    changes.push(
      [m('parent'), `${rules.parent} → ${rules.parent + 1}`],
      [m('start'), 'Gear ' + rules.start],
    )
    fees.forEach((name, i) => {
      changes.push([m(name) + ' · TVARA', `${old.prices[i] || '—'} → ${rules.prices[i]}`])
      changes.push([m(name) + ' · bps', `${old.burns[i] ?? '—'} → ${rules.burns[i]}`])
    })
    periods.forEach((name, i) =>
      changes.push([m(name), `${old.windows[i] ?? '—'} → ${rules.windows[i]}`]),
    )
  }
  return changes.length ? <Facts rows={changes} /> : null
}
