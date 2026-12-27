import { useState } from 'react'
import { CircleCheck, Clock3, TriangleAlert } from 'lucide-react'
import type { View } from '../session/view'
import { RuleAudit } from './Rules'
import { changeRows, problem, states, pending, type Change, type Group } from './ruleChanges'

type Props = { view: View; group: Group; change: Change }

export function Progress({ view, group, change, retry }: Props & { retry: () => void }) {
  const { l, s } = view
  const { record, version, state, count } = change
  const start = change.start ?? pending(view, group)
  const left = start == null ? undefined : Math.max(0, start - s.gear)
  const active = state === 'active'
  const error = problem(change)
  const Icon = error ? TriangleAlert : active ? CircleCheck : Clock3
  const duration = record && record.start - record.scheduled
  const progress =
    record && duration && duration > 0
      ? Math.max(0, Math.min(100, Math.floor(((s.gear - record.scheduled) * 100) / duration)))
      : undefined
  return (
    <section className="change-progress" data-state={state} aria-live="polite">
      <div className="progress-line">
        <div className="progress-title">
          <span className="phase">
            <Icon size={16} />
            {l(states[state])}
          </span>
          <b>
            {!error && version > 1 && 'v' + (version - 1) + ' → '}v{version}
          </b>
          {count != null && (
            <span>
              {count} {l('changedCount')}
            </span>
          )}
        </div>
        {left !== undefined && !active && (
          <strong>{l('gearLeft').replace('{n}', String(left))}</strong>
        )}
      </div>
      {!error && progress !== undefined && (
        <div className="wait-line">
          <progress max={100} value={progress} aria-label={l('awaitingRule')} />
          <b>{progress}%</b>
        </div>
      )}
      {!error && state !== 'loading' && group === 'rules' && (
        <ol className="wait-stages">
          {(['scheduledRule', 'awaitingRule', 'active'] as const).map((label, i) => (
            <li
              key={label}
              data-reached={active || i < 2}
              aria-current={(active ? 2 : 1) === i ? 'step' : undefined}
            >
              {l(label)}
            </li>
          ))}
        </ol>
      )}
      <div className="progress-line rule-meta">
        {record && (
          <span>
            {l('scheduledAt')} · Gear {record.scheduled}
          </span>
        )}
        <span>
          {l('checkedAt')} · Gear {s.gear}
        </span>
        {start != null && (
          <span>
            {l('activateAt')} · Gear {start}
          </span>
        )}
        {error ? (
          <button className="secondary" onClick={retry}>
            {l('recheck')}
          </button>
        ) : (
          !active && !!start && !view.params.has('at') && <span>{l('untilActive')}</span>
        )}
      </div>
      {version > 1 && change.after && !change.before && <p>{l('noPrevious')}</p>}
    </section>
  )
}

export function ChangeDetails({ view, change, group }: Props) {
  const { l } = view
  const { comparison, record, version } = change
  const [open, setOpen] = useState(false)
  return (
    <details className="rule-audit" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {comparison && !problem(change) && <span>{l('matching')} · </span>}
        {l(group === 'limits' ? 'scheduleDetails' : 'verifyDetails')}
      </summary>
      {open && (
        <>
          {record && (
            <>
              <p>
                {l('scheduledAt')} · Gear {record.scheduled}
              </p>
              <p>
                {l('decisionId')} · <code>{record.decision}</code>
              </p>
              <pre>{JSON.stringify(record, null, 2)}</pre>
            </>
          )}
          {comparison?.ledgers.map(({ name, current, next, target }) => (
            <div className="ledger-row" key={name}>
              <b>{name}</b>
              <span>
                {l('inForce')} · {current ? 'v' + current.version : l('unknownValue')}
              </span>
              {next != null && (
                <span>
                  {l('waitingLimits')} · Gear {next}
                </span>
              )}
              <span>
                {l('target')} ·{' '}
                {target ? 'v' + target.version + ' · Gear ' + target.start : l('missingRecord')}
              </span>
              {target && <code>{target.digest}</code>}
            </div>
          ))}
          {group === 'rules' && <RuleAudit view={view} target={version} />}
        </>
      )}
    </details>
  )
}

export function formatValue(view: View, value: string | undefined, unit: string) {
  return value === '' || value === undefined
    ? view.l('unknownValue')
    : value + (unit === '%' ? '' : ' ') + unit
}

export function CompactChanges({ view, group, change }: Props) {
  const { l } = view
  if (!change.after) return null
  if (!change.before && change.version > 1) return null
  return (
    <div className="compact-change">
      {changeRows(view, group, change)
        .filter((row) => row.changed || change.version === 1)
        .map(({ field, before, after }) => (
          <div key={field.name}>
            <span>{field.label}</span>
            <b>
              {before !== undefined && formatValue(view, before, field.unit) + ' → '}
              {formatValue(view, after, field.unit)}
            </b>
          </div>
        ))}
    </div>
  )
}
