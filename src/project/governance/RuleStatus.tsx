import { Link } from 'react-router-dom'
import type { Preview, Receipt } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { fields } from './parameters'
import { decimal } from './ruleFields'
import { PublicId } from '../ui/Facts'

export type Tracking = { preview: Preview; receipt?: Receipt; tx: string }

export function resultLabel({ s }: View, { preview, receipt }: Tracking) {
  if (!receipt) return 'unsure'
  if (receipt.state === 'failed' || receipt.program === 'rejected') return 'failed'
  if (receipt.state === 'partial') return 'partial'
  if (preview.action === 'proposeLimits') return receipt.id ? 'motions' : 'unsure'
  const target = preview.intent?.limits
  if (target) {
    if (s.limits && s.limits.current.version > target.parent + 1) return 'priorLimits'
    const row = [s.limits?.current, s.limits?.next].find((r) => r?.version === target.parent + 1)
    if (
      !row ||
      !receipt.message ||
      row.decision !== receipt.message ||
      row.start !== target.start ||
      fields.some(([name]) => row.values[name] !== target.values[name])
    )
      return 'unsure'
    return row === s.limits?.current && s.gear >= row.start ? 'active' : 'limitScheduled'
  }
  const rule = preview.intent?.rules
  if (!rule) return 'unsure'
  const r = s.rules
  if (r.version > rule.parent + 1) return 'priorLimits'
  if (
    receipt.state === 'confirmed' &&
    r.version === rule.parent + 1 &&
    r.digest &&
    s.gear >= rule.start &&
    [r.explore, r.buy, r.birth, r.transfer, r.travel].every(
      (n, i) => n && decimal(n) === decimal(rule.prices[i]!),
    ) &&
    r.burns?.join() === rule.burns.join() &&
    r.windows?.join() === rule.windows.join()
  )
    return 'active'
  return 'ruleUnverified'
}
export function RuleStatus({ view, track }: { view: View; track: Tracking }) {
  const { l, m, link, s } = view
  const { receipt, tx, preview } = track
  const target = preview.intent?.limits ?? preview.intent?.rules
  const rule = preview.intent?.rules
  const actual = s.rules.actualSpeech
  const status = resultLabel(view, track)
  return (
    <div className="tracked">
      {receipt && (
        <small>
          {l('final')} · {receipt.block.slice(0, 10)}…
        </small>
      )}
      <strong className="block" role="status">
        {l(status)}
        {receipt?.id ? ' #' + receipt.id : ''}
      </strong>
      {target && (
        <p>
          {l('target')} · v{target.parent + 1} · Gear {target.start}
        </p>
      )}
      {rule && (
        <p>
          {l('currentSpeech')} · {actual?.join(' / ') ?? l('unverified')} →{' '}
          {rule.windows.slice(3).join(' / ')}{' '}
          {actual && (actual[0] !== rule.windows[3] || actual[1] !== rule.windows[4]) && (
            <strong>{l('differs')}</strong>
          )}
        </p>
      )}
      {receipt?.program && <p>{m(receipt.program)}</p>}
      {receipt?.id && (
        <Link to={link(2, { id: receipt.id })}>
          {l('decisions')} #{receipt.id} →
        </Link>
      )}
      {tx && (
        <details>
          <summary>{l('txResult')}</summary>
          <PublicId value={tx} l={l} />
          {receipt && (
            <>
              <Link to={link(0, { block: receipt.block, tx })}>{l('inclusion')} →</Link>
              {receipt.message && <p>Message ID · {receipt.message}</p>}
            </>
          )}
          {preview.intent?.hash && (
            <p>
              {l('newId')} · {preview.intent.hash}
            </p>
          )}
        </details>
      )}
    </div>
  )
}
