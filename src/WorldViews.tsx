import {
  programs,
  votingTerms,
  ledgerRole,
  ledgerOptions,
  groupThreshold,
  motionKind,
  officeName,
} from '@myaiworld/vara/council'
import { Check, Copy, Landmark, Moon, Sun, Cloud, Clock3 } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type {
  CouncilClient,
  World,
  CouncilPin as Pin,
  Motion,
  Change,
} from '@myaiworld/vara/council'
import { LimitPanel, MotionLimits } from './Limits'
import type { Translate } from './dashboardCopy'

export type View = {
  s: World
  pin: Pin
  client: CouncilClient
  l: Translate
  params: URLSearchParams
  link: (section: number, fields?: Record<string, string | number>) => string
}

function PublicId({ value, l }: { value: string; l: Translate }) {
  const [state, setState] = useState<'copyId' | 'copiedId' | 'error'>('copyId')
  return (
    <span className="public-id">
      <span>{value}</span>
      <button
        type="button"
        aria-label={l(state)}
        title={l(state)}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setState('copiedId')
          } catch {
            setState('error')
          }
        }}
        onBlur={() => setState('copyId')}
      >
        {state === 'copiedId' ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </span>
  )
}

export function Rules({ view: { s, l } }: { view: View }) {
  const r = s.rules
  return (
    <>
      <h2>
        {l('rules')} <small>v{r.version}</small>
      </h2>
      <Facts
        rows={[
          ...(['explore', 'buy', 'birth', 'transfer', 'travel'] as const).map(
            (key): [string, string] => [
              l(key === 'travel' ? 'travelBase' : key),
              r[key] ? r[key] + ' TVARA' : l('unquoted'),
            ],
          ),
          [l('plannedSpeech'), r.windows ? r.windows.slice(3).join(' / ') : '—'],
          [l('currentSpeech'), r.actualSpeech?.join(' / ') ?? '—'],
          [l('roundWindow'), r.window ?? '—'],
          [l('ruleChange'), r.next ? 'Gear ' + r.next : '—'],
        ]}
      />
    </>
  )
}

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

export function Treasury({ view }: { view: View }) {
  const { s, client, l, params, pin, link } = view
  const navigate = useNavigate()
  const id = params.get('burn') ?? ''
  const vault = s.vault
  const query = useQuery({
    queryKey: ['burn', s.hash, id],
    enabled: !!id && !!vault && !!client.burnOrder,
    queryFn: () => client.burnOrder!(s.hash, id),
  })
  if (!programs(pin).some((p) => p.id === 'treasury')) return null
  if (!vault)
    return (
      <p role="alert">
        {l('vaultTitle')} · {l('error')}
      </p>
    )
  const order = query.data
  const states = [
    'error',
    order && order.execute <= s.gear ? 'ready' : 'pending',
    'byFinance',
    'byExpiry',
    'burnCancelled',
  ] as const
  return (
    <div className="columns treasury">
      <article>
        <h2>
          <Landmark size={21} />
          {l('vaultTitle')} · TVARA
        </h2>
        <div className="vault-total">
          <span>{l('spendable')}</span>
          <strong>{vault.available}</strong>
        </div>
        <Facts
          rows={[
            [l('vaultIn'), vault.received],
            [l('vaultTopUp'), vault.deposited],
            [l('vaultOut'), vault.withdrawn],
            [l('vaultWaiting'), vault.pending],
            [l('vaultLocked'), vault.locked],
            [l('verifiedBurn'), vault.burned],
            [l('vaultOwner'), <PublicId key={vault.finance} value={vault.finance} l={l} />],
          ]}
        />
      </article>
      <article>
        <h2>
          <Clock3 size={21} />
          {l('burnLookup')}
        </h2>
        <p>{l('burnNote')}</p>
        <form
          key={id}
          onSubmit={(event) => {
            event.preventDefault()
            const burn = String(new FormData(event.currentTarget).get('burn')).toLowerCase()
            navigate(link(3, { burn }))
          }}
        >
          <label>
            {l('proposalDigest')} · H256
            <input
              name="burn"
              pattern="0x[0-9a-fA-F]{64}"
              placeholder="0x…"
              maxLength={66}
              required
              defaultValue={id}
            />
          </label>
          <button>{l('find')}</button>
        </form>
        {order ? (
          <>
            <div className="burn-result">
              {l(states[order.status] ?? 'error')} · {order.amount} TVARA
            </div>
            <Facts
              rows={[
                [l('createdAt'), `Gear ${order.created}`],
                [l('earliest'), `Gear ${order.execute}`],
                [l('closedAt'), order.closed ? `Gear ${order.closed}` : '—'],
              ]}
            />
          </>
        ) : id ? (
          message(query, l)
        ) : null}
      </article>
    </div>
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

function message(query: { isError: boolean; isPending: boolean }, l: Translate) {
  return query.isError ? (
    <p role="alert">{l('error')}</p>
  ) : query.isPending ? (
    <p role="status">…</p>
  ) : (
    <p>{l('empty')}</p>
  )
}

export function LandView({ view }: { view: View }) {
  const { s, l, params, client, link } = view
  const navigate = useNavigate()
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
          <form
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
                ({x}, {z}) / #{data.plot} / {l(data.revealed ? 'revealed' : 'hidden')}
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
              <Link
                className="record"
                key={a.wallet}
                to={link(3, { payer: a.wallet, nonce: a.nonce })}
              >
                #{a.resident} {a.wallet}{' '}
                <span>
                  {l('order')} {a.nonce}
                </span>
              </Link>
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

export function Status({ record, view: { s, l } }: { record: Motion | Change; view: View }) {
  const result = 'result' in record ? record.result : record.executed ? 1 : record.stale ? 3 : 0
  const state =
    result === 1
      ? 'executed'
      : result === 2
        ? 'canceled'
        : result === 3 || s.gear >= record.until
          ? 'expired'
          : !record.ready
            ? 'pending'
            : s.gear < record.ready
              ? 'notice'
              : 'ready'
  const left = (state === 'notice' ? record.ready : record.until) - s.gear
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

function Approval({ view, m }: { view: View; m: Motion }) {
  const { l } = view
  const activated = view.s.governance?.activated
  const previous =
    activated === m.opened ? 'error' : activated && activated < m.opened ? 'active' : 'none'
  return (
    <>
      <Facts
        rows={[
          [l('changes'), motionName(l, m.action)],
          [l('originalState'), m.limits ? 'v' + m.limits.parent : l(previous)],
          [
            l('requestedState'),
            motionKind(m.action) === 'grant'
              ? l('grantTerms')
              : motionKind(m.action) === 'revoke'
                ? l('stopFuture')
                : motionName(l, m.action),
          ],
          [
            l('threshold'),
            motionKind(m.action) !== 'revoke' ? l('technical') + ' + G' + m.stage : 'G' + m.stage,
          ],
          [l('target'), m.limits ? 'World' : m.shop],
          ...(!m.limits ? [['Code', m.code] as [string, string]] : []),
          ['Manifest', m.manifest],
          ['Digest', m.digest],
          [
            l('technical') + ' / ' + m.techEpoch,
            motionKind(m.action) === 'revoke' ? '—' : (m.technical ?? l('pending')),
          ],
          [
            l('approve') + ' G' + m.stage + ' / ' + m.g1Epoch,
            m.approvals.join(', ') || l('pending'),
          ],
          [l('votes'), m.votes],
          [l('earliest'), m.ready || '—'],
          [l('until'), m.until],
          [l(m.limits ? 'dispatch' : 'executed'), m.executed || '—'],
        ]}
      />
      {m.limits && <MotionLimits view={view} motion={m} />}
      <details>
        <summary>{l('original')}</summary>
        <code>{m.body}</code>
      </details>
    </>
  )
}

function Control({ view: { s, l, pin } }: { view: View }) {
  return (
    <>
      {!s.finance ? (
        l('error')
      ) : (
        <>
          {s.capabilities?.management && !s.finance.policy && <p role="alert">{l('error')}</p>}
          {s.finance.groups.map((group) => (
            <div key={group.delegate}>
              <h3>
                {group.proxy === 'Any'
                  ? l('control')
                  : group.proxy === 'CancelProxy'
                    ? l('veto')
                    : group.proxy}
              </h3>
              <Facts
                rows={[
                  [l('address'), group.delegate],
                  ['Proxy', group.proxy + ' / ' + group.delay],
                  [groupThreshold(group) ?? '?', group.members.join(', ') || l('unquoted')],
                ]}
              />
            </div>
          ))}
          {!s.finance.groups.some((row) => row.proxy === 'CancelProxy') && (
            <p>
              {l('veto')} / {l('vacant')}
            </p>
          )}
        </>
      )}
    </>
  )
}

function Voting({ view: { s, l, pin } }: { view: View }) {
  const g = s.governance
  const ballot = g?.voting
  if (!g || !ballot) return null
  const terms = votingTerms(s, pin)!
  return (
    <article>
      <h2>
        {l('voting')} · G{g.stage}
      </h2>
      <div className="ballot-stats">
        <div>
          {l('votingRound')}
          <strong>#{ballot.round}</strong>
          <small>
            Gear {terms.start} – {terms.end}
          </small>
        </div>
        <div>
          {l('stageBallots')}
          <strong>{terms.threshold ? `${ballot.votes.length} / ${terms.threshold}` : '—'}</strong>
          <small>
            {l('voteNotice')} · {ballot.notice}
          </small>
        </div>
        <div>
          {l('bond')}
          <strong>{ballot.bond} TVARA</strong>
          <small>
            {l('hold')} · {ballot.hold}
          </small>
        </div>
      </div>
      {ballot.votes.map((vote) => (
        <div className="record" key={vote.token}>
          <strong>
            #{vote.token} · v{vote.version}
          </strong>
          <PublicId value={vote.wallet} l={l} />
          <span>Gear {vote.at}</span>
        </div>
      ))}
    </article>
  )
}

export function GovernanceView({ view, roles }: { view: View; roles: boolean }) {
  const { s, l, pin, params, client, link } = view
  const navigate = useNavigate()
  const g = s.governance
  const section = roles ? 1 : 2
  const latest = roles ? g?.latestChange : g?.latest
  const id = Number(params.get('id') ?? latest)
  const query = useQuery<Motion | Change | null>({
    queryKey: ['record', s.hash, section, id],
    enabled: !!g && id > 0,
    queryFn: async () =>
      roles
        ? (g!.changes.find((c) => c.id === id) ?? client.change(s.hash, id))
        : (g!.motions.find((m) => m.id === id) ?? client.motion(s.hash, id)),
  })
  if (!('manifest' in pin))
    return (
      <article>
        {roles ? (
          <Control view={view} />
        ) : (
          <>
            <Rules view={view} />
            <LimitPanel view={view} />
          </>
        )}
      </article>
    )
  if (!g) return <p role="alert">{l('error')}</p>
  const m = query.data
  const { charter } = pin.root
  const roster = charter.committee.filter((a) => !/^0x0+$/.test(a))
  const recent = roles ? g.changes : g.motions
  return (
    <>
      {!roles && <LimitPanel view={view} />}
      {!roles && <Voting view={view} />}
      <div className="columns">
        {roles ? (
          <>
            <article>
              <h2>{l('history')}</h2>
              <Facts
                rows={[
                  [l('founder'), charter.founder],
                  [l('committee'), roster.join(', ') || l('vacant')],
                  [
                    l('nominee'),
                    g.voting?.nominee
                      ? `${g.voting.nominee[0]} · Gear < ${g.voting.nominee[1]}`
                      : l('none'),
                  ],
                ]}
              />
              {g.offices.map((row) => (
                <div key={row.role}>
                  <h3>
                    {officeName(row.role) === 'technical'
                      ? l('technical')
                      : officeName(row.role) === 'leader'
                        ? 'G1'
                        : '—'}
                  </h3>
                  <Facts
                    rows={[
                      [l('address'), <PublicId key={row.holder} value={row.holder} l={l} />],
                      [l('generation'), row.epoch],
                      [
                        l('pending'),
                        row.pending ? (
                          <Link to={link(1, { id: row.pending })}>#{row.pending}</Link>
                        ) : (
                          l('empty')
                        ),
                      ],
                    ]}
                  />
                </div>
              ))}
              {g.offices.length > 1 && g.offices[0]?.holder === g.offices[1]?.holder && (
                <p>{l('combined')}</p>
              )}
            </article>
            <article>
              <h2>{l('control')}</h2>
              <Control view={view} />
            </article>
          </>
        ) : (
          <>
            <article>
              <h2>{l('ledger')}</h2>
              <Facts
                rows={[
                  [l('target'), g.workshop],
                  [l('grant'), g.activated ? 'Gear ' + g.activated : l('none')],
                  [
                    l('revoke'),
                    g.stopped ? 'Gear ' + g.stopped : g.revoked ? l('pending') : l('none'),
                  ],
                  [l('relay'), g.delivery ? 'Gear < ' + g.delivery : '—'],
                  ['Manifest', pin.manifest],
                ]}
              />
            </article>
            <article>
              <Rules view={view} />
            </article>
          </>
        )}
      </div>
      <article>
        <h2>{roles ? l('history') : l('motions')}</h2>
        {latest === 0 && !g.missing.length && <p>{l('empty')}</p>}
        {g.missing.length > 0 && (
          <p role="alert">
            {l('gap')} {g.missing.join(', ')}
          </p>
        )}
        {recent.map((row) => (
          <Link
            key={row.id}
            className="record"
            aria-current={id === row.id ? 'page' : undefined}
            to={link(section, { id: row.id })}
          >
            #{row.id}{' '}
            {'role' in row
              ? officeName(row.role) === 'technical'
                ? l('technical')
                : officeName(row.role) === 'leader'
                  ? 'G1'
                  : '—'
              : motionName(l, row.action)}
            <Status record={row} view={view} />
          </Link>
        ))}
        {latest ? (
          <form
            key={section + '-' + id}
            onSubmit={(e) => {
              e.preventDefault()
              navigate(link(section, { id: String(new FormData(e.currentTarget).get('id')) }))
            }}
          >
            <label>
              {l('id')}
              <input type="number" min="1" max={latest} defaultValue={id} name="id" required />
            </label>
            <button>{l('find')}</button>
            {id > 1 && <Link to={link(section, { id: id - 1 })}>{l('previous')}</Link>}
            {id < latest && <Link to={link(section, { id: id + 1 })}>{l('next')}</Link>}
          </form>
        ) : (
          <p>{l('empty')}</p>
        )}
        {m ? (
          <>
            <h3>
              #{m.id} <Status record={m} view={view} />
            </h3>
            {'body' in m ? (
              <Approval view={view} m={m} />
            ) : (
              <Facts
                rows={[
                  [l('action'), l(m.resign ? 'resign' : 'appoint')],
                  [l('generation'), m.epoch],
                  [l('address'), m.from],
                  [l('target'), m.to],
                  [l('earliest'), m.ready],
                  [l('until'), m.until],
                  [l('close'), m.at || '—'],
                ]}
              />
            )}
          </>
        ) : (
          !!latest && message(query, l)
        )}
      </article>
    </>
  )
}

function OrderView({ view: { s, params, l, client, link } }: { view: View }) {
  const navigate = useNavigate()
  const payer = params.get('payer') ?? '',
    nonce = params.get('nonce') ?? ''
  const ledger = ledgerRole(params.get('ledger'))
  const query = useQuery({
    queryKey: ['order', s.hash, payer, nonce, ledger],
    enabled: !!payer && !!nonce,
    queryFn: () => client.order(s.hash, payer, nonce, ledger),
  })
  const data = query.data
  return (
    <article>
      <h2>{l('order')}</h2>
      <form
        key={[payer, nonce, ledger].join()}
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          navigate(
            link(3, {
              payer: String(form.get('payer')).trim(),
              nonce: String(form.get('nonce')),
              ...(form.get('ledger') ? { ledger: String(form.get('ledger')) } : {}),
            }),
          )
        }}
      >
        <label>
          {l('programLedger')}
          <select
            name="ledger"
            defaultValue={ledgerOptions().find((o) => o.role === ledger)?.id ?? ''}
          >
            <option value="">{l('autoLedger')}</option>
            {ledgerOptions().map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="wide">
          {l('payer')}
          <input name="payer" required defaultValue={payer} />
        </label>
        <label>
          Nonce
          <input name="nonce" required defaultValue={nonce} inputMode="numeric" pattern="[0-9]+" />
        </label>
        <button>{l('find')}</button>
      </form>
      {payer &&
        nonce &&
        (data ? (
          <>
            <Facts
              rows={[
                [
                  l('programLedger'),
                  data.ledger ? ledgerOptions().find((o) => o.role === data.ledger)?.label : '—',
                ],
                [l('rules'), data.version ?? '—'],
                [l('source'), data.source],
                [l('action'), data.action],
                [l('round'), data.round],
                [l('received'), data.attached],
                [l('locked'), data.locked],
                [l('refundSent'), data.refund],
              ]}
            />
            {data.payments.map((p, i) => (
              <Facts
                key={i}
                rows={[
                  [p.purpose === 1 ? l('projectSent') : l('refundSent'), p.value + ' TVARA'],
                  [l('target'), p.recipient],
                  ['Message ID', p.message ?? l('pending')],
                  [
                    l('receipt'),
                    p.credit ? (
                      <Link to={link(3, { end: p.credit.block })}>
                        #{p.credit.block} / {p.credit.index} / {p.credit.hash}
                      </Link>
                    ) : p.message ? (
                      l('error') + ' · Gear ' + p.sentAt
                    ) : (
                      l('due')
                    ),
                  ],
                ]}
              />
            ))}
          </>
        ) : query.error?.message === 'AMBIGUOUS_LEDGER' ? (
          <p role="alert">{l('conflict')}</p>
        ) : (
          message(query, l)
        ))}
    </article>
  )
}

export function Inclusion({ view: { params, s, l, client } }: { view: View }) {
  const tx = params.get('tx') ?? '',
    block = params.get('block') ?? ''
  const query = useQuery({
    queryKey: ['inclusion', s.hash, block, tx],
    enabled: !!tx && !!block,
    queryFn: () => client.inclusion(s.hash, block, tx),
  })
  const data = query.data
  if (!tx || !block) return null
  return (
    <article>
      <h2>{l('inclusion')}</h2>
      <p>{l('scope')}</p>
      <Facts
        rows={[
          [l('hash'), block],
          ['Tx', tx],
        ]}
      />
      {data ? (
        <Facts
          rows={[
            [l('native'), data.height + ' / ' + data.index],
            [l('address'), data.signer],
            ['Call', data.call],
            ['Events', data.events.join(', ')],
          ]}
        />
      ) : (
        message(query, l)
      )}
    </article>
  )
}

export function FinanceView({ view }: { view: View }) {
  const { s, l, pin, client, params, link } = view
  const f = s.finance
  const end = Number(params.get('end') ?? s.native)
  const query = useQuery({
    queryKey: ['transfers', s.hash, end],
    queryFn: () => client.transfers(s.hash, end),
  })
  const page = query.data
  const filter = params.get('flow')
  const selected = filter === 'in' || filter === 'out' ? filter : 'all'
  const navigate = useNavigate()
  const rows = page?.rows.filter(
    (row) => selected === 'all' || (selected === 'in') === (row.to === pin.root.project),
  )
  return (
    <>
      <Treasury view={view} />
      <div className="columns">
        <article>
          <h2>{l('free')} / TVARA</h2>
          <Facts
            rows={[
              ['P', pin.root.project],
              ...(['free', 'reserved', 'frozen', 'spendable'] as const).map(
                (key): [string, string] => [l(key), f?.[key] ?? l('error')],
              ),
            ]}
          />
        </article>
        <article>
          <h2>{l('received')} / TVARA</h2>
          <Facts
            rows={(
              [
                'received',
                'projectSent',
                'pending',
                'due',
                'refundSent',
                'locked',
                'verifiedBurn',
              ] as const
            ).map((key) => [l(key), s.funds?.[key] ?? l('error')])}
          />
        </article>
      </div>
      <OrderView view={view} />
      <article>
        <h2>{l('flow')}</h2>
        <p>{l('unknown')}</p>
        <div className="commands">
          <select
            aria-label={l('flow')}
            value={selected}
            onChange={(e) => navigate(link(3, { end, flow: e.target.value }))}
          >
            <option value="all">{l('flowAll')}</option>
            <option value="in">{l('inflow')}</option>
            <option value="out">{l('outflow')}</option>
          </select>
          {page && (
            <span>
              #{page.from} … #{page.end}
            </span>
          )}
          {page && page.from > 1 && (
            <Link to={link(3, { end: page.from - 1, flow: selected })}>{l('previous')}</Link>
          )}
          {page && page.end < s.native && (
            <Link to={link(3, { end: Math.min(s.native, page.end + 12), flow: selected })}>
              {l('next')}
            </Link>
          )}
        </div>
        <form
          key={params.get('end')}
          onSubmit={(e) => {
            e.preventDefault()
            navigate(
              link(3, { end: Number(new FormData(e.currentTarget).get('end')), flow: selected }),
            )
          }}
        >
          <label>
            {l('native')}
            <input type="number" name="end" min={1} max={s.native} required defaultValue={end} />
          </label>
          <button>{l('find')}</button>
        </form>
        {page && page.gaps.length > 0 && (
          <p role="alert">
            {l('gap')} {page.gaps.join(', ')}
          </p>
        )}
        {rows?.length
          ? rows.map((row) => (
              <div key={row.block + '-' + row.index} className="record">
                #{row.block}/{row.index}{' '}
                {row.to === pin.root.project ? row.from + ' → P' : 'P → ' + row.to}
                <strong>{row.value} TVARA</strong>
              </div>
            ))
          : page?.gaps.length
            ? null
            : message(query, l)}
      </article>
      <article>
        <h2>{l('noticeList')}</h2>
        {!f
          ? l('error')
          : !f.announcements.length && !f.approvals.length
            ? l('empty')
            : f.announcements.map((a) => (
                <Facts
                  key={a.hash}
                  rows={[
                    ['Hash', a.hash],
                    [l('address'), a.delegate],
                    [l('earliest'), a.ready ?? '—'],
                    [l('remaining'), a.ready === undefined ? '—' : Math.max(0, a.ready - s.native)],
                  ]}
                />
              ))}
        {f?.approvals.map((a) => (
          <Facts
            key={a.hash}
            rows={[
              [l('partial'), a.hash],
              [l('address'), a.signers.join(', ')],
            ]}
          />
        ))}
        <Control view={view} />
      </article>
    </>
  )
}
