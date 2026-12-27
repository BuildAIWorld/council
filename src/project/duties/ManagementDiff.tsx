import { ledgerOptions } from '@myaiworld/vara/council'
import type { Intent, Preview } from '@myaiworld/vara/council'
import type { ManagementCopy } from './managementCopy'
import { fields, previewLimits, fees, periods, baseline } from '../governance/parameters'
import { decimal, percent } from '../governance/ruleFields'
import type { ReactNode } from 'react'
import { AccountId, Facts } from '@/project/ui/Facts'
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
  const changes: [string, ReactNode][] = []
  const account = (value: string) => <AccountId value={value} l={l} full />
  if (preview.attached && preview.attached !== '0')
    changes.push([m('attached'), preview.attached + ' TVARA'])
  if (terms.payer) changes.push([l('payer'), account(terms.payer)], ['Nonce', terms.nonce!])
  if (terms.ledger)
    changes.push([
      m('ledgerRole'),
      ledgerOptions().find((o) => o.role === terms.ledger)?.label ?? '—',
    ])
  if (terms.point) changes.push(['X, Z', `${terms.point.x}, ${terms.point.z}`])
  if (terms.index !== undefined)
    changes.push(
      [m('payIndex'), String(terms.index)],
      [l('target'), evidence.recipient ? account(evidence.recipient) : '—'],
      ['TVARA', evidence.amount ?? '—'],
    )
  if (terms.hash && !terms.rules) changes.push([m('proposal'), terms.hash])
  if (terms.delay !== undefined) changes.push([m('delay'), String(terms.delay)])
  if (terms.token) changes.push([m('token'), terms.token], [m('version'), terms.version!])
  if (evidence.round !== undefined) changes.push([m('round'), String(evidence.round)])
  if (evidence.digest && terms.action === 'voteMotion')
    changes.push([m('proposal'), evidence.digest])
  if (evidence.hold)
    changes.push([m('hold'), String(evidence.hold)], ['TVARA', evidence.bond ?? '—'])
  if (evidence.vault)
    changes.push(
      [m('vault'), account(evidence.vault.finance)],
      [l('spendable'), evidence.vault.available + ' TVARA'],
    )
  if (evidence.order)
    changes.push(['TVARA', evidence.burnValue ?? '—'], [l('earliest'), 'Gear ' + evidence.order[2]])
  const kept: [string, string][] = []
  function compare(label: string, before: string, after: string) {
    if (decimal(before) === decimal(after)) kept.push([label, before])
    else changes.push([label, before + ' → ' + after])
  }
  const schedule = terms.limits ?? previewLimits(preview)
  const base = terms.limits ? (evidence.limits ?? s.limits) : s.limits
  if (schedule && base) {
    changes.push(
      [m('parent'), 'v' + schedule.parent + ' → v' + (schedule.parent + 1)],
      [m('start'), 'Gear ' + schedule.start],
    )
    for (const [name, key] of fields)
      compare(l(key), String(base.current.values[name]), String(schedule.values[name]))
  }
  if (terms.rules && evidence.rules) {
    const rules = terms.rules
    const old = baseline(evidence.rules)
    changes.push(
      [m('parent'), 'v' + rules.parent + ' → v' + (rules.parent + 1)],
      [m('start'), 'Gear ' + rules.start],
    )
    fees.forEach((name, i) => {
      compare(m(name) + ' · TVARA', old.prices[i] || '—', rules.prices[i]!)
      compare(
        m(name) + ' · ' + m('burn') + ' (%)',
        percent(old.burns[i]) || '—',
        percent(rules.burns[i]),
      )
    })
    periods.forEach((name, i) =>
      compare(m(name) + ' · Gear', String(old.windows[i] ?? '—'), String(rules.windows[i])),
    )
  }
  return changes.length ? (
    <>
      <Facts rows={changes} />
      {kept.length > 0 && (
        <details>
          <summary>
            {l('unchangedRows')} · {kept.length}
          </summary>
          <Facts rows={kept} />
        </details>
      )}
    </>
  ) : null
}
