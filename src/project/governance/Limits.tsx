import { Actions } from '../duties/Actions'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Motion } from '@myaiworld/vara/council'
import type { Translate } from '@/project/dashboardCopy'
import type { View } from '@/project/session/view'

import { fields, limitState, type Version } from './parameters'

function VersionInfo({ l, row }: { l: Translate; row: Version }) {
  return (
    <details className="limit-info">
      <summary>
        v{row.version} · {l('activateAt')} · Gear {row.start}
      </summary>
      <p>
        {l('scheduledAt')} · Gear {row.scheduled}
      </p>
      <p>
        {l('decisionId')} <code>{row.decision}</code>
      </p>
    </details>
  )
}

export function LimitPanel({ view }: { view: View }) {
  const { s, l, client } = view
  const limits = s.limits
  const [lookup, setLookup] = useState<number>()
  const history = useQuery({
    queryKey: ['limits', s.hash, lookup],
    enabled: !!lookup && !!limits && !!client.limitVersion,
    queryFn: () => client.limitVersion!(s.hash, lookup!),
  })
  if (!limits)
    return (
      <p role="alert">
        {l('limits')} · {l('unverified')}
      </p>
    )
  const { hard, current, round, next, playersUsed, entriesUsed, remaining } = limits
  const rows: [string, Partial<typeof hard>][] = [
    [l('ceiling'), hard],
    [l('active') + ' · v' + current.version, current.values],
    [
      l('openedLimits') + ' · v' + round.version,
      { survey: round.values.survey, entries: round.values.entries, players: round.values.players },
    ],
    [l('waitingLimits') + (next ? ' · v' + next.version : ''), next?.values ?? {}],
  ]
  if (history.data)
    rows.push([l('priorLimits') + ' · v' + history.data.version, history.data.values])
  return (
    <article className="limit-panel">
      <h2>{l('limits')}</h2>
      <p>
        {l('usedLimits')} · {l('participants')} {playersUsed}/{round.values.players} ·{' '}
        {l('perRound')} {entriesUsed}/{round.values.entries} ·{' '}
        <strong>
          {l('freeEntries')} {remaining}
        </strong>
      </p>
      <table className="wide-limits">
        <thead>
          <tr>
            <th scope="col">{l('limits')}</th>
            {fields.map(([name, key]) => (
              <th scope="col" key={name}>
                {l(key)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([title, values]) => (
            <tr key={title}>
              <th scope="row">{title}</th>
              {fields.map(([name]) => (
                <td key={name}>{values[name] ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="compact-limits">
        {fields.map(([name, key]) => (
          <details key={name}>
            <summary>
              {l(key)}
              <strong>{current.values[name]}</strong>
            </summary>
            <dl>
              {rows.map(([title, values]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{values[name] ?? '—'}</dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
      {s.governance && !next && !!s.limitNotice && (
        <Actions
          view={view}
          items={s.governance.stage === 1 ? ['scheduleLimits'] : ['proposeLimits']}
        />
      )}
      <p>{l('limitNote')}</p>
      <VersionInfo row={current} l={l} />
      {next && <VersionInfo row={next} l={l} />}
      {client.limitVersion && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setLookup(Number(new FormData(e.currentTarget).get('limitVersion')))
          }}
        >
          <label>
            {l('priorLimits')}
            <input
              type="number"
              required
              min={1}
              max={current.version}
              defaultValue={Math.max(1, current.version - 1)}
              name="limitVersion"
            />
          </label>
          <button type="submit">{l('find')}</button>
        </form>
      )}
      {lookup && (
        <div role="status">
          {history.data ? (
            <VersionInfo row={history.data} l={l} />
          ) : history.isError ? (
            l('error')
          ) : history.isPending ? (
            '…'
          ) : (
            l('none')
          )}
        </div>
      )}
    </article>
  )
}

export function MotionLimits({ view: { s, l, client }, motion }: { view: View; motion: Motion }) {
  const p = motion.limits!
  const active = s.limits?.current
  const previous = useQuery({
    queryKey: ['limits', s.hash, p.parent],
    enabled: active?.version !== p.parent && !!client.limitVersion,
    queryFn: () => client.limitVersion!(s.hash, p.parent),
  })
  const parent = active?.version === p.parent ? active : previous.data
  const row = [s.limits?.current, s.limits?.next].find((v) => v?.version === p.parent + 1)
  const version = useQuery({
    queryKey: ['limits', s.hash, p.parent + 1],
    enabled: !!motion.executed && !row && !!client.limitVersion,
    queryFn: () => client.limitVersion!(s.hash, p.parent + 1),
  })
  return (
    <div className="limit-motion">
      <strong>
        v{p.parent} → v{p.parent + 1} · Gear {p.start}
      </strong>
      <dl>
        {fields.map(([name, key]) => (
          <div key={name}>
            <dt>{l(key)}</dt>
            <dd>
              {parent?.values[name] ?? '—'} → {p.values[name]}
            </dd>
          </div>
        ))}
      </dl>
      {previous.isError && <p role="alert">{l('unverified')}</p>}
      {motion.executed > 0 && (
        <p>{l(limitState(motion, row ?? version.data, s.gear, active?.version))}</p>
      )}
    </div>
  )
}
