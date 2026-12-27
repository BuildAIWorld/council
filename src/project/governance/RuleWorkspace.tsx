import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleCheck,
  Clock3,
  History,
  Pencil,
  ChevronRight,
  Search,
  LockKeyhole,
} from 'lucide-react'
import type { View } from '../session/view'
import { position } from '../ui/navigation'
import { fields } from './parameters'
import { RuleAudit } from './Rules'
import { LimitPanel } from './Limits'
import { RuleStatus } from './RuleStatus'
import { blockedReason, parameters, type RuleAction } from './ruleFields'

function EditLink({
  view,
  action,
  field,
  reason,
}: {
  view: View
  action: RuleAction
  field?: string
  reason: string
}) {
  const { l, m, permissions } = view
  if (reason)
    return field ? (
      <span title={reason} aria-label={reason}>
        <LockKeyhole size={15} />
      </span>
    ) : (
      <span className="lock-reason">{reason}</span>
    )
  const label = field && parameters(view, action).find((f) => f.name === field)?.label
  const text = field
    ? l('modify')
    : !permissions
      ? l('conditions')
      : action === 'proposeLimits'
        ? m(action)
        : l('modify') + ' ' + l(action === 'scheduleRules' ? 'feeTime' : 'runLimits')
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
function Family({ view, action, open }: { view: View; action: RuleAction; open: () => void }) {
  const { l, s, tracking } = view
  const rules = action === 'scheduleRules'
  const base = rules ? s.rules.version : s.limits?.current.version
  const next = s.limits?.next
  const start = rules ? s.rules.next : next?.start
  const reason = blockedReason(view, action)
  const track = rules ? tracking?.rules : tracking?.limits
  const changed = fields.filter(
    ([name]) => !rules && next && next.values[name] !== s.limits?.current.values[name],
  )
  const target = changed[0]
  const remaining = start ? Math.max(0, start - s.gear) : 0
  return (
    <article className="family">
      <div className="family-line">
        <h2>
          {l(rules ? 'feeTime' : 'runLimits')}{' '}
          <small>
            {' '}
            {base ? 'v' + base : '—'}
            {start && base ? ' → v' + (base + 1) : ''}
          </small>
        </h2>
        {start ? (
          <span className="scheduled">
            <Clock3 size={15} />
            {l('waitingLimits')}
          </span>
        ) : !reason && view.permissions ? (
          <span className="editable">
            <CircleCheck size={15} />
            {l('availableNow')}
          </span>
        ) : null}
      </div>
      <div>
        {target && next ? (
          <>
            {l(target[1])}{' '}
            <b>
              {s.limits?.current.values[target[0]]} → {next.values[target[0]]}
            </b>{' '}
            {changed.length > 1 ? ' +' + (changed.length - 1) : ''} ·{' '}
          </>
        ) : null}
        {start ? (
          <strong className="time-left">
            {remaining ? l('remaining') + ' ' + remaining : l('checkActive')}
          </strong>
        ) : rules ? (
          l('feeItems')
        ) : s.limits ? (
          <>
            {l('participants')} {s.limits.playersUsed}/{s.limits.round.values.players} ·{' '}
            {l('freeEntries')} {s.limits.remaining}
          </>
        ) : (
          l('unverified')
        )}
      </div>
      {!!start && !rules && next && start > next.scheduled && (
        <progress
          aria-label={l('viewProgress')}
          value={Math.max(0, s.gear - next.scheduled)}
          max={start - next.scheduled}
        />
      )}
      <div className="family-line">
        <small>
          {start ? 'Gear ' + start + ' · ' + l('untilActive') : base ? l('noSchedule') : ''}
        </small>
        {start ? (
          <button className="secondary" onClick={open}>
            {l('viewProgress')}
            <ChevronRight size={16} />
          </button>
        ) : (
          <EditLink view={view} action={action} reason={reason} />
        )}
      </div>
      {track && (
        <>
          <RuleStatus view={view} track={track} />
          {!start && (
            <button className="secondary" onClick={open}>
              {l('checkTarget')}
            </button>
          )}
        </>
      )}
    </article>
  )
}

export function RuleWorkspace({ view }: { view: View }) {
  const { l, s, m } = view
  const [section, setSection] = useState(0)
  const [filter, setFilter] = useState('')
  const [history, setHistory] = useState(false)
  const [historyTarget, setHistoryTarget] = useState<{ name: 'rules' | 'limits' | null }>({
    name: null,
  })
  const target = historyTarget.name
  const area = useRef<HTMLDivElement>(null)
  const limits = s.limits
  const action: RuleAction = s.governance?.stage === 1 ? 'scheduleLimits' : 'proposeLimits'
  const groups = ['runLimits', 'feeSplit', 'timeRules'] as const
  const fees = parameters(view, 'scheduleRules')
  const lists = [parameters(view, action), fees.slice(0, 5), fees.slice(10)]
  const query = filter.trim().toLocaleLowerCase()
  function reveal(name: 'rules' | 'limits' | null = null) {
    setHistoryTarget({ name })
    setHistory(true)
  }
  useEffect(() => {
    if (!history || !area.current) return
    const focus = target === 'rules' ? area.current.lastElementChild : area.current
    area.current.focus({ preventScroll: true })
    focus?.scrollIntoView({ block: 'start' })
  }, [history, historyTarget])

  const selected = view.tracking?.rules?.preview.intent?.rules
  return (
    <>
      <div className="families" data-section={section === 0 ? 'limits' : 'rules'}>
        <Family action={action} view={view} open={() => reveal('limits')} />
        <Family action="scheduleRules" view={view} open={() => reveal('rules')} />
      </div>
      <article className="parameter-list">
        <div className="rule-tools">
          <div className="group-picks">
            {groups.map((key, i) => (
              <button
                key={key}
                aria-pressed={!query && section === i}
                onClick={() => {
                  setFilter('')
                  setSection(i)
                }}
              >
                {l(key)}
              </button>
            ))}
          </div>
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
          <button
            className="secondary"
            aria-expanded={history}
            onClick={() => (history ? setHistory(false) : reveal())}
          >
            <History size={16} />
            {l('ruleHistory')}
          </button>
        </div>
        {lists.map((list, i) => {
          if (!query && section !== i) return null
          const rows = list.filter((p) =>
            (p.label + ' ' + p.unit + (i === 1 ? ' bps % ' + m('burn') : ''))
              .toLocaleLowerCase()
              .includes(query),
          )
          if (!rows.length) return null
          const family = i === 0 ? action : 'scheduleRules'
          const reason = blockedReason(view, family)
          return (
            <section key={i} className="parameter-group">
              {query && <h3>{l(groups[i]!)}</h3>}
              <div className="parameter-row column-labels">
                <span>{l(groups[i]!)}</span>
                <span>{l('currentValue')}</span>
                <span>{i === 0 ? l('waitingLimits') : i === 2 ? l('actual') : m('burn')}</span>
                <span>{l('action')}</span>
              </div>
              {rows.map((p) => {
                const name = p.name as keyof NonNullable<typeof limits>['hard']
                const locked = i === 0 && ['survey', 'entries', 'players'].includes(p.name)
                const speech = p.name === 'proof' ? 1 : p.name === 'cooldown' ? 0 : undefined
                const actual = speech === undefined ? undefined : s.rules.actualSpeech?.[speech]
                const pending = i === 0 ? limits?.next?.values[name] : undefined
                const burn = i === 1 ? fees[list.indexOf(p) + 5] : undefined
                const rate = burn?.value ? burn.value + '%' : l('unverified')
                return (
                  <div key={p.name} className="parameter-row">
                    <div>
                      <strong>{p.label}</strong>
                      {i === 0 && limits && (
                        <small>
                          {l('ceiling')} {p.max}
                          {locked
                            ? ' · ' + l('openedLimits') + ' ' + limits.round.values[name]
                            : ''}
                        </small>
                      )}
                    </div>
                    <b>{p.value !== '' ? p.value + ' ' + p.unit : l('unverified')}</b>
                    {burn && !reason ? (
                      <Link
                        className="edit-link rate"
                        aria-label={l('modify') + ' · ' + burn.label}
                        state={{ field: burn.name, fromRules: true }}
                        to={position(view, { duties: 1, action: family })}
                      >
                        {rate}
                        <Pencil size={13} />
                      </Link>
                    ) : (
                      <span>
                        {burn
                          ? rate
                          : pending !== undefined
                            ? pending + ' ' + p.unit
                            : speech !== undefined
                              ? (actual ?? l('unverified'))
                              : '—'}
                      </span>
                    )}
                    <EditLink view={view} action={family} field={p.name} reason={reason} />
                  </div>
                )
              })}
              {i === 0 && <p>{l('limitNote')}</p>}
              {i === 2 && (
                <p>
                  {s.rules.actualSpeech &&
                    s.rules.windows &&
                    s.rules.actualSpeech.some((v, j) => s.rules.windows?.[j + 3] !== v) && (
                      <strong>{l('differs')} · </strong>
                    )}
                  {m('ruleNote')}
                </p>
              )}
            </section>
          )
        })}
        <p className="no-results">{l('empty')}</p>
      </article>
      {history && (
        <div className="columns rule-history" ref={area} tabIndex={-1}>
          <LimitPanel view={view} />
          <RuleAudit
            key={target ?? 'both'}
            view={view}
            target={s.rules.next ? s.rules.version + 1 : selected ? selected.parent + 1 : undefined}
          />
        </div>
      )}
    </>
  )
}
