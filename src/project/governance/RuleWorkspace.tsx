import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Search, Clock3, ArrowRight } from 'lucide-react'
import type { View } from '../session/view'
import { recordState } from '../ui/Facts'
import { position } from '../ui/navigation'
import { fields } from './parameters'
import { RuleHistory } from './RuleHistory'
import { ChangeDetails, Progress, formatValue } from './RuleComparison'
import {
  actionFor,
  changeRows,
  current,
  groups,
  initialGroup,
  pending,
  problem,
  title,
  states,
  useChange,
  type Group,
  type Change,
} from './ruleChanges'
import { RuleStatus } from './RuleStatus'
import { blockedReason, parameters, type RuleAction } from './ruleFields'

function EditLink({ view, action, field }: { view: View; action: RuleAction; field?: string }) {
  const { l, m } = view
  const label = field && parameters(view, action).find((f) => f.name === field)?.label
  const text = field ? l('modify') : action === 'proposeLimits' ? m(action) : l('batchEdit')
  return (
    <Link
      aria-label={label ? l('modify') + ' · ' + label : undefined}
      className={field ? 'edit-link' : 'launch-rule'}
      to={position(view, { duties: 1, action })}
      state={{ field, fromRules: true }}
    >
      {!field && <Pencil size={15} />}
      {text}
    </Link>
  )
}
type Props = { view: View; group: Group }

function ParameterTable({
  view,
  group,
  change,
  query,
  editable,
}: Props & {
  change?: Change
  query: string
  editable: boolean
}) {
  const { l, s } = view
  const action = actionFor(view, group)
  const future = !!pending(view, group)
  const comparing = !!change && (future || !!change.before)
  const rows = changeRows(view, group, change).filter(({ field }) =>
    (field.label + ' ' + field.unit + (field.kind === 'burn' ? ' bps' : ''))
      .toLocaleLowerCase()
      .includes(query),
  )
  if (!rows.length) return <p className="no-results">{l('empty')}</p>
  const diff = !!change?.before && !!change.after
  const kept = rows.filter((r) => !r.changed)
  function row({ field, before, after, changed }: (typeof rows)[number]) {
    const { name, unit, value, label } = field
    const key = fields.find(([k]) => k === name)?.[0]
    const locked =
      group === 'limits' &&
      s.limits &&
      key &&
      (key === 'survey' || key === 'players' || key === 'entries') &&
      s.limits.round.values[key] !== s.limits.current.values[key]
        ? s.limits.round.values[key]
        : undefined
    const left = future ? value : before
    const right = comparing ? after : value
    return (
      <div key={name} className="parameter-row" data-field={name} data-changed={changed}>
        <div>
          <strong>{label}</strong>
          {field.max != null && (
            <small>
              {l('ceiling')} {field.max} {unit}
              {locked != null && (
                <em>
                  {' '}
                  · {l('roundStillUses')} {locked} {unit}
                </em>
              )}
            </small>
          )}
        </div>
        {comparing && (
          <>
            <span>{formatValue(view, left, unit)}</span>
            <span aria-hidden>→</span>
          </>
        )}
        <b>{formatValue(view, right, unit)}</b>
        {editable && <EditLink view={view} action={action} field={name} />}
      </div>
    )
  }
  const sections = ['prices', 'burnRates', 'timeRules'] as const
  return (
    <div className="parameter-group" data-compare={comparing} data-editable={editable}>
      <div className="parameter-row column-labels">
        <span>{l('parameter')}</span>
        {comparing && (
          <>
            <span>{l(future ? 'inForce' : 'beforeChange')}</span>
            <ArrowRight size={16} />
          </>
        )}
        <span>{l(comparing && future ? 'waitingLimits' : 'inForce')}</span>
        {editable && <span>{l('action')}</span>}
      </div>
      {diff ? (
        <>
          {rows.filter((r) => r.changed).map(row)}
          {query
            ? kept.map(row)
            : !!kept.length && (
                <details className="unchanged">
                  <summary>
                    {l('unchangedRows')} · {kept.length}
                  </summary>
                  {kept.map(row)}
                </details>
              )}
        </>
      ) : group === 'limits' ? (
        rows.map(row)
      ) : (
        (['price', 'burn', 'count'] as const).map((kind, i) => {
          const part = rows.filter((r) => r.field.kind === kind)
          return part.length ? (
            <section key={kind}>
              <h3>{l(sections[i]!)}</h3>
              {part.map(row)}
            </section>
          ) : null
        })
      )}
    </div>
  )
}

function Speech({ view, change }: { view: View; change?: Change }) {
  const { s, l, m } = view
  const actual = s.rules.actualSpeech
  const target = change?.comparison?.target
  const different = actual?.some((v, i) => v !== s.rules.windows?.[i + 3])
  if (actual && !different) return null
  const early = change?.state === 'waiting' && actual?.every((v, i) => v === target?.windows[i + 3])
  return (
    <div className="speech-note">
      <b>{l(!actual ? 'currentSpeech' : early ? 'earlySpeech' : 'differs')}</b>
      {actual
        ? ' · ' +
          m('cooldown') +
          ' ' +
          actual[0] +
          ' Gear · ' +
          m('proof') +
          ' ' +
          actual[1] +
          ' Gear'
        : ' · ' + l('unknownValue')}
    </div>
  )
}

export function RuleWorkspace({ view }: { view: View }) {
  const { s, l, params } = view
  const requested = groups.find((g) => g === params.get('group'))
  const [selected, select] = useState<Group | undefined>(requested)
  const [filter, setFilter] = useState('')
  const [last, setLast] = useState<Partial<Record<Group, number>>>({})
  const nextLimits = s.limits?.next?.version
  const nextFees = s.rules.next ? s.rules.version + 1 : undefined
  const inconsistent = s.capabilities?.reason === 'WORLD_RULES'
  useEffect(() => {
    select(requested)
    setFilter('')
  }, [requested])
  // Remember publicly observed targets, independently of which account sent a transaction.
  useEffect(() => {
    if (nextLimits || nextFees)
      setLast((old) => ({
        limits: nextLimits ?? old.limits,
        rules: nextFees ?? old.rules,
      }))
  }, [nextLimits, nextFees])
  const limits = useChange(
    view,
    'limits',
    nextLimits ?? (last.limits === s.limits?.current.version ? last.limits : undefined),
  )
  const fees = useChange(
    view,
    'rules',
    nextFees ?? (inconsistent || last.rules === s.rules.version ? s.rules.version : undefined),
  )
  const group = selected ?? initialGroup(view, fees.change)
  useEffect(() => {
    if (!selected && pending(view, group) && fees.change?.state !== 'loading') select(group)
  }, [selected, group, nextLimits, nextFees, fees.change?.state])
  const { change, retry } = group === 'rules' ? fees : limits
  const track = view.tracking?.[group]
  const action = actionFor(view, group)
  const reason = blockedReason(view, action)
  const editable = !reason && !problem(change) && !view.disconnected
  const version = current(view, group)
  const future = pending(view, group)
  const showLast =
    !view.disconnected && version && version > 1 && !future && !(group === 'rules' && inconsistent)
  const status = view.disconnected
    ? 'lost'
    : params.has('at')
      ? 'pinned'
      : view.paused
        ? 'paused'
        : undefined
  return (
    <article className="rule-workspace">
      <div className="rule-tools">
        <h2>{l('rulesTab')}</h2>
        {!view.disconnected && <RuleHistory view={view} group={group} />}
      </div>
      <div className="group-picks">
        {groups.map((key) => {
          const start = pending(view, key)
          const left = start == null ? null : Math.max(0, start - s.gear)
          const info = key === 'limits' ? limits.change : fees.change
          const id = current(view, key)
          return (
            <button
              key={key}
              aria-pressed={group === key}
              onClick={() => {
                select(key)
                setFilter('')
              }}
            >
              {l(title(key))} <small>{id ? 'v' + id : '—'}</small>
              {problem(info) || (key === 'rules' && inconsistent) || !id ? (
                <small className="alert-label">
                  {l(info && problem(info) ? states[info.state] : 'unknownValue')}
                </small>
              ) : (
                left != null && (
                  <small className="waiting-badge">
                    <Clock3 size={14} />
                    {left ? l('remaining') + ' ' + left : l('checkActive')}
                  </small>
                )
              )}
            </button>
          )
        })}
      </div>
      <div className="parameter-list" key={group}>
        {status && (
          <div className="progress-line rule-meta snapshot-state">
            <span>
              {l(status)} · Gear {s.gear}
            </span>
            <button className="secondary" onClick={retry}>
              {l('refresh')}
            </button>
          </div>
        )}
        {group === 'limits' &&
          !future &&
          s.governance?.motions?.map((motion) => {
            if (!motion.limits || motion.limits.parent !== version) return null
            const status = recordState(motion, s.gear, s.governance?.delivery)
            if (status === 'expired' || status === 'canceled') return null
            return (
              <Link
                key={motion.id}
                className="progress-line snapshot-state"
                to={view.link(2, { id: motion.id })}
              >
                {l('motions')} #{motion.id} · {l(status === 'executed' ? 'dispatch' : status)} →
              </Link>
            )
          })}
        {track && !future && <RuleStatus view={view} track={track} />}
        {change && <Progress view={view} group={group} change={change} retry={retry} />}
        {group === 'rules' && <Speech view={view} change={change} />}
        <div className="parameter-tools">
          <label className="rule-search">
            <Search size={16} />
            <input
              type="search"
              value={filter}
              aria-label={l('lookupRule')}
              placeholder={l('lookupRule')}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          {showLast && (
            <button
              className="secondary last-change"
              onClick={() => setLast((old) => ({ ...old, [group]: change ? undefined : version }))}
            >
              {l(change ? 'allParameters' : 'lastChange')}
            </button>
          )}
          {editable ? (
            <EditLink view={view} action={action} />
          ) : (
            !future && view.permissions && !problem(change) && <small>{reason}</small>
          )}
        </div>
        {!version ? (
          <p role="alert">{l('unverified')}</p>
        ) : (
          <ParameterTable
            view={view}
            group={group}
            change={change}
            editable={editable}
            query={filter.trim().toLocaleLowerCase()}
          />
        )}
        {track && !!future && <RuleStatus view={view} track={track} />}
        {!view.disconnected && change && (
          <ChangeDetails view={view} change={change} group={group} />
        )}
      </div>
    </article>
  )
}
