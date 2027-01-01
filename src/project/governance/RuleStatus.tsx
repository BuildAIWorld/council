import { Link } from 'react-router-dom'
import type { Preview, Receipt } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { useChange, type Change } from './ruleChanges'
import { CompactChanges, Progress } from './RuleComparison'
import { fields } from './parameters'
import { decimal } from './ruleFields'
import { PublicId } from '../ui/Facts'

export type Tracking = { preview: Preview; receipt?: Receipt; tx: string }

export function resultLabel({ s }: View, { preview, receipt }: Tracking, change?: Change) {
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
    if (row === s.limits?.current && s.gear >= row.start) return 'active'
    return s.gear >= row.start ? 'checkActive' : 'limitScheduled'
  }
  const rule = preview.intent?.rules
  if (!rule) return 'unsure'
  const r = s.rules
  if (r.version > rule.parent + 1) return 'priorLimits'
  if (change) {
    const target = change.comparison?.target
    if (change.state === 'loading') return 'includedRule'
    if (
      !target ||
      !preview.intent?.hash ||
      target.proposal !== preview.intent.hash ||
      target.start !== rule.start ||
      target.version !== rule.parent + 1 ||
      !target.prices.every((v, i) => decimal(v) === decimal(rule.prices[i]!)) ||
      target.burns.join() !== rule.burns.join() ||
      target.windows.join() !== rule.windows.join()
    )
      return 'ruleUnverified'
    if (change.state === 'active') return 'active'
    if (change.state === 'waiting') return 'waitingLimits'
    if (change.state === 'checking') return 'checkActive'
    return 'ruleUnverified'
  }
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
export function RuleStatus({
  view,
  track,
  showChange,
}: {
  view: View
  track: Tracking
  showChange?: boolean
}) {
  const { l, m, link, s } = view
  const { receipt, tx, preview } = track
  const target = preview.intent?.limits ?? preview.intent?.rules
  const rule = preview.intent?.rules
  const actual = s.rules.actualSpeech
  const group = rule ? 'rules' : 'limits'
  const known = rule
    ? s.rules.next || s.rules.version > rule.parent
    : s.limits?.next || s.limits?.current.version === (target?.parent ?? 0) + 1
  const { change, retry } = useChange(
    view,
    group,
    known && receipt && target && preview.action !== 'proposeLimits'
      ? target.parent + 1
      : undefined,
  )
  const status = resultLabel(view, track, change)
  const matched =
    change &&
    showChange &&
    ['waitingLimits', 'limitScheduled', 'checkActive', 'active'].includes(status)
  return (
    <div className="tracked">
      {receipt && (
        <small>
          {l('final')} · {receipt.block.slice(0, 10)}…
        </small>
      )}
      {receipt && status === 'ruleUnverified' && <p>{l('includedRule')}</p>}
      {matched && change ? (
        <>
          <Progress view={view} group={group} change={change} retry={retry} />
          <CompactChanges view={view} group={group} change={change} />
        </>
      ) : (
        <strong className="block" role="status">
          {l(status)}
          {receipt?.id ? ' #' + receipt.id : ''}
        </strong>
      )}
      {target && !matched && preview.action !== 'proposeLimits' && (
        <p>
          {l('target')} · v{target.parent + 1} · Gear {target.start}
        </p>
      )}
      {rule && !matched && (
        <p>
          {l('currentSpeech')} · {actual?.join(' / ') ?? l('unverified')} →{' '}
          {rule.windows.slice(3, 5).join(' / ')}{' '}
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
      {(tx || preview.intent?.hash) && (
        <details>
          <summary>{l('txResult')}</summary>
          {tx && <PublicId value={tx} l={l} />}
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
