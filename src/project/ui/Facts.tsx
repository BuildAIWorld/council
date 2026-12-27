import { address, motionKind } from '@myaiworld/vara/council'
import { Check, ChevronDown, Copy } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import type { Motion, Change } from '@myaiworld/vara/council'
import type { Translate } from '@/project/dashboardCopy'
import type { View } from '@/project/session/view'

type Identifier = { value: string; l: Translate }

export function PublicId({ value, l }: Identifier) {
  const label = value.length <= 24 ? value : value.slice(0, 10) + '…' + value.slice(-8)
  return <CopyId key={value} value={value} label={label} l={l} />
}

// A hash can have the same shape as a wallet. Call only for known account fields.
export function AccountId({ value, l, full = false }: Identifier & { full?: boolean }) {
  if (!address.isValid(value)) return <span>{value || '—'}</span>
  const hex = address.toHex(value)
  if (/^0x0+$/.test(hex)) return <span>{l('vacantAccount')}</span>
  const vara = address.toSS58(hex)
  return <CopyId key={hex} value={vara} label={full ? vara : address.shorten(hex)} hex={hex} l={l} />
}

function CopyId({ value, label, hex, l }: Identifier & { label: string; hex?: string }) {
  const [state, setState] = useState<'copiedId' | 'error'>()
  const [expanded, setExpanded] = useState(false)
  const copy = l(state ?? (hex ? 'copyAccount' : 'copyId'))
  return (
    <span className="public-id">
      <button
        type="button"
        className="id-value"
        title={value}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span dir="ltr">
          {expanded ? value : label}
          {expanded && hex && <small className="account-hex">Hex · {hex}</small>}
        </span>
        {hex && <ChevronDown aria-hidden className="account-expand" size={14} />}
      </button>
      <button
        type="button"
        aria-label={copy}
        title={copy}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setState('copiedId')
          } catch {
            setState('error')
          }
        }}
        onBlur={() => setState(undefined)}
      >
        {state === 'copiedId' ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </span>
  )
}

export function Facts({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl>
      {rows.map(([k, v], i) => (
        <Fragment key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </Fragment>
      ))}
    </dl>
  )
}

export function message(query: { isError: boolean; isPending: boolean }, l: Translate) {
  return query.isError ? (
    <p role="alert">{l('error')}</p>
  ) : query.isPending ? (
    <p role="status">…</p>
  ) : (
    <p>{l('empty')}</p>
  )
}

function readyAt(record: Motion | Change, delivery: number) {
  return 'result' in record ? Math.max(record.ready, delivery) : record.ready
}

export function recordState(record: Motion | Change, gear: number, delivery = 0) {
  const result = 'result' in record ? record.result : record.executed ? 1 : record.stale ? 3 : 0
  return result === 1
    ? 'executed'
    : result === 2
      ? 'canceled'
      : result === 3 || gear >= record.until
        ? 'expired'
        : !record.ready
          ? 'pending'
          : gear < readyAt(record, delivery)
            ? 'notice'
            : 'ready'
}
export function Status({ record, view: { s, l } }: { record: Motion | Change; view: View }) {
  const delivery = s.governance?.delivery ?? 0
  const state = recordState(record, s.gear, delivery)
  const left = (state === 'notice' ? readyAt(record, delivery) : record.until) - s.gear
  return (
    <span className={'state ' + state}>
      {l(state === 'executed' && 'limits' in record && record.limits ? 'dispatch' : state)}{' '}
      {['notice', 'ready', 'pending'].includes(state) && (
        <small>
          {l('remaining')} {left} (≈ {left * 3}s)
        </small>
      )}
    </span>
  )
}

export function motionName(l: Translate, action: number) {
  const kind = motionKind(action)
  return kind === 'unknown' ? l('error') : l(kind)
}
