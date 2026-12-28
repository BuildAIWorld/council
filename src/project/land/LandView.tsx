import { plotLookup } from './plotLookup'
import { Actions } from '../duties/Actions'
import { Moon, Sun, Cloud } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { View } from '@/project/session/view'
import { AccountId, Facts, message } from '@/project/ui/Facts'
export function Observation({
  view: { client, s, l, link },
  x,
  z,
}: {
  view: View
  x: number
  z: number
}) {
  const query = useQuery({
    queryKey: ['observation', s.hash, x, z],
    queryFn: () => client.observation!(s.hash, { x, z }),
    enabled: !!client.observation,
  })
  const sample = query.data
  const minutes = Math.floor((sample?.time ?? 0) / 60000)
  const clock = [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  return (
    <div className="observation">
      <Link to={link(4, { x, z })}>
        {l('station')} · {x}, {z}
      </Link>
      {sample ? (
        <>
          <span>
            {sample.day ? <Sun size={18} /> : <Moon size={18} />}
            {clock}
          </span>
          <span>{sample.temperature.toFixed(1)} °C</span>
          <span>
            <Cloud size={16} />
            {l('clouds')} {sample.cloud}%
          </span>
        </>
      ) : (
        message(query, l)
      )}
    </div>
  )
}

export function Progress({ view: { s, l } }: { view: View }) {
  return (
    <div className="distribution">
      <span>
        {l('plots')} / {l('capacity')}
      </span>
      <strong>
        {(100 * s.count) / s.capacity < 0.001 && s.count > 0
          ? '<0.001'
          : ((100 * s.count) / s.capacity).toFixed(3)}
        %
      </strong>
      <progress aria-label={l('plots')} value={s.count} max={s.capacity} />
      <Facts
        rows={[
          [l('initial'), s.initial.toLocaleString()],
          [l('capacity'), s.capacity.toLocaleString()],
          [l('plots'), s.count.toLocaleString()],
        ]}
      />
    </div>
  )
}

export function LandView({ view }: { view: View }) {
  const { s, l, params, client, link } = view
  const navigate = useNavigate()
  const grid = plotLookup(client)
  const x = Number(params.get('x') ?? s.origins[0]!.x)
  const z = Number(params.get('z') ?? s.origins[0]!.z)
  const round = Number(params.get('round') ?? Math.max(1, s.round - 1))
  const query = useQuery({
    queryKey: ['land', s.hash, x, z, round],
    queryFn: () => client.land(s.hash, { x, z }, round),
  })
  const data = query.data
  const cx = Math.floor(x / 64) * 64,
    cz = Math.floor(z / 64) * 64
  const locate = (x: number, z: number) => navigate(link(4, { x, z, round }))
  return (
    <>
      <div className="columns">
        <article>
          <h2>{l('map')}</h2>
          <form key={x + ',' + z} className="query-row" onSubmit={e => {
            e.preventDefault()
            const field = e.currentTarget.elements.namedItem('code') as HTMLInputElement
            const point = grid.find(field.value)
            if (point) locate(point.x, point.z)
          }}>
            <label>
              {l('map')} · #
              <input name="code" autoComplete="off" autoCapitalize="none" spellCheck={false}
                required defaultValue={grid.code(x, z) ?? ''} onInput={e => {
                  const field = e.currentTarget
                  field.setCustomValidity(grid.find(field.value) ? '' : l('map') + ' · #')
                }} />
            </label>
            <button>{l('find')}</button>
          </form>
          <form className="query-row multi-query"
            key={[x, z, round].join()}
            onSubmit={(e) => {
              e.preventDefault()
              const fields = new FormData(e.currentTarget)
              navigate(
                link(4, {
                  x: Number(fields.get('x')),
                  z: Number(fields.get('z')),
                  round: Number(fields.get('round')),
                }),
              )
            }}
          >
            {(['x', 'z', 'round'] as const).map((name) => (
              <label key={name}>
                {name === 'round' ? l('round') : name.toUpperCase()}
                <input
                  type="number"
                  required
                  name={name}
                  min={name === 'round' ? 1 : -524288}
                  max={name === 'round' ? 4294967295 : 524287}
                  defaultValue={{ x, z, round }[name]}
                />
              </label>
            ))}
            <button>{l('find')}</button>
          </form>
          {data ? (
            <>
              {data.revealed && <Observation view={view} x={x} z={z} />}
              <svg
                className="parcel-map"
                viewBox="0 0 64 64"
                role="img"
                aria-label={l('map')}
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect()
                  locate(
                    cx + Math.floor(((e.clientX - box.left) * 64) / box.width),
                    cz + Math.floor(((e.clientY - box.top) * 64) / box.height),
                  )
                }}
              >
                <defs>
                  <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
                    <path d="M1 0H0V1" />
                  </pattern>
                </defs>
                <rect width="64" height="64" fill="url(#grid)" />
                {data.cells.map((p) => (
                  <rect key={p.x + ',' + p.z} width="1" height="1" x={p.x - cx} y={p.z - cz}>
                    <title>
                      {p.x}, {p.z}
                    </title>
                  </rect>
                ))}
                <circle cx={x - cx + 0.5} cy={z - cz + 0.5} r="1.3" />
              </svg>
              <p>
                ({x}, {z}) / #{grid.code(x, z) ?? '—'} / {l(data.revealed ? 'revealed' : 'hidden')}
              </p>
              <p>
                {l('map')} ({cx / 64}, {cz / 64}) / {l('plots')} {data.cells.length} / 4096
              </p>
            </>
          ) : (
            message(query, l)
          )}
        </article>
        <article>
          <h2>
            {l('people')} · {s.population}
          </h2>
          <Progress view={view} />
          <Actions view={view} items={['deliverStock']} />
          <h2>{l('origin')}</h2>
          <div className="origins">
            {s.origins.map((p) => (
              <button
                key={p.x + ',' + p.z}
                aria-pressed={p.x === x && p.z === z}
                onClick={() => locate(p.x, p.z)}
              >
                ({p.x}, {p.z}) <strong>{p.residents}</strong>
              </button>
            ))}
          </div>
        </article>
      </div>
      <article>
        <h2>
          {l('round')} #{round}
        </h2>
        {data?.round ? (
          <>
            <Facts
              rows={[
                [l('until'), data.round.deadline],
                [l('close'), data.round.closed],
                [l('rules'), data.round.version],
                ['Draw', data.round.draw ?? '—'],
              ]}
            />
            {data.round.entrants.map((a) => (
              <div className="record" key={a.wallet}>
                #{a.resident}
                <AccountId value={a.wallet} l={l} />
                <Link to={link(3, { payer: a.wallet, nonce: a.nonce })}>
                  {l('order')} {a.nonce} →
                </Link>
              </div>
            ))}
          </>
        ) : round === s.round && s.deadline ? (
          <p>
            {l('pending')} / Gear {s.deadline}
          </p>
        ) : (
          message(query, l)
        )}
      </article>
    </>
  )
}
