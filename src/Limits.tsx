import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { World, Motion, Intent, Preview } from '@myaiworld/vara/council'
import type { Translate } from './dashboardCopy'
import type { View } from './WorldViews'

type Status = NonNullable<World['limits']>
type Version = Status['current']
export const fields = [
  ['survey', 'perResident'],
  ['entries', 'perRound'],
  ['players', 'participants'],
  ['buy', 'perOrder'],
  ['steps', 'perTrip'],
] as const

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

export function LimitPanel({ view: { s, l, client } }: { view: View }) {
  const limits = s.limits
  const [lookup, setLookup] = useState<number>()
  const history = useQuery({
    queryKey: ['limits', s.hash, lookup],
    enabled: !!lookup && !!limits && !!client.limitVersion,
    queryFn: () => client.limitVersion!(s.hash, lookup!),
  })
  if (!limits) return null
  const { hard, current, round, next, playersUsed, entriesUsed, remaining } = limits
  const rows: [string, Partial<Status['hard']>][] = [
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
      <table>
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

// A governance dispatch alone does not prove that World accepted the schedule.
export function limitState(m: Motion, row: Version | null | undefined, gear: number) {
  const p = m.limits
  if (
    !p ||
    !row ||
    row.version !== p.parent + 1 ||
    row.decision !== m.digest ||
    row.start !== p.start ||
    fields.some(([name]) => row.values[name] !== p.values[name])
  )
    return 'dispatch'
  return row.start > gear ? 'waitingLimits' : 'active'
}

export function MotionLimits({ view: { s, l, client }, motion }: { view: View; motion: Motion }) {
  const p = motion.limits!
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
      <p>{fields.map(([name, key]) => l(key) + ' ' + p.values[name]).join(' · ')}</p>
      {motion.executed > 0 && <p>{l(limitState(motion, row ?? version.data, s.gear))}</p>}
    </div>
  )
}

// The SDK returns a schedule in the motion for ballots and as direct evidence for reviews.
export function previewLimits(preview?: Preview): Intent['limits'] {
  if (preview?.intent?.limits) return preview.intent.limits
  const e = preview?.details?.evidence
  if (!e) return
  const m = 'motion' in e ? e.motion : e
  if (!m || typeof m !== 'object' || !('limits' in m)) return
  const value = m.limits
  if (
    value &&
    typeof value === 'object' &&
    'parent' in value &&
    'values' in value &&
    'start' in value
  )
    return value as NonNullable<Intent['limits']>
}
