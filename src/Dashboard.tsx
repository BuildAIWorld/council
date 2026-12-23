import { useEffect, useRef, useState } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, RefreshCw, ShieldCheck } from 'lucide-react'
import type { Copy, Locale } from './i18n'
import type { CouncilClient, CouncilSDK, Pin, World } from './councilTypes'
import { topics } from './projectTopics'
import { worlds } from './liveProject'
import { translator } from './dashboardCopy'
import { Duties } from './Duties'
import {
  Inclusion,
  LandView,
  FinanceView,
  GovernanceView,
  Status,
  Facts,
  Progress,
  type View,
} from './WorldViews'

type Props = { t: Copy; locale: Locale; section: number }

function Overview({ view, t }: { view: View; t: Copy }) {
  const { s, pin, l, link } = view
  const g = s.governance
  const notices = [
    ...(g?.motions ?? [])
      .filter((m) => !m.executed && !m.stale && m.until > s.gear)
      .map((m) => ({ id: m.id, section: 2, ready: m.ready, until: m.until })),
    ...(g?.changes ?? []).filter((c) => c.result === 0).map((c) => ({ ...c, section: 1 })),
  ].sort((a, b) => a.until - b.until)
  return (
    <>
      <div className="indicators">
        {(
          [
            [4, l('people'), s.population.toLocaleString()],
            [4, l('plots'), s.count.toLocaleString()],
            [3, l('projectSent'), s.funds?.projectSent],
            [3, l('free'), s.finance?.free],
          ] as const
        ).map(([id, title, value]) => (
          <Link key={title} to={link(id)}>
            <span>
              {title}
              <ChevronRight size={16} />
            </span>
            <strong>{value ?? l('error')}</strong>
            {id === 3 && value && <small>TVARA</small>}
          </Link>
        ))}
      </div>
      <div className="columns">
        <article>
          <h2>{t.project.sections[4][0]}</h2>
          <Link className="progress-link" to={link(4)}>
            <Progress view={view} />
          </Link>
          <h2>
            {l('rules')} v{s.rules.version}
          </h2>
          <Facts
            rows={(['birth', 'explore', 'buy', 'transfer'] as const).map((key) => [
              l(key),
              s.rules[key] + ' TVARA',
            ])}
          />
        </article>
        <article>
          <h2>{l('motions')}</h2>
          {!g || g.missing.length
            ? l('error')
            : !g.motions.length
              ? l('empty')
              : g.motions.slice(0, 3).map((m) => (
                  <Link key={m.id} className="record" to={link(2, { id: m.id })}>
                    #{m.id} {l(m.action === 1 ? 'grant' : 'revoke')}{' '}
                    <Status record={m} view={view} />
                  </Link>
                ))}
          <h2>{l('pending')}</h2>
          {!g
            ? l('error')
            : notices.length
              ? notices.map((n) => (
                  <Link
                    key={n.section + '-' + n.id}
                    className="record"
                    to={link(n.section, { id: n.id })}
                  >
                    {t.project.sections[n.section]![0]} #{n.id} <span>Gear {n.until}</span>
                  </Link>
                ))
              : !s.finance
                ? l('error')
                : !s.finance.announcements.length && l('empty')}
          {s.finance?.announcements.map((a) => (
            <Link className="record" key={a.hash} to={link(3)}>
              {l('noticeList')}{' '}
              <span>
                {l('native')} {a.height + 30}
              </span>
            </Link>
          ))}
          <h2>{t.project.sections[1][0]}</h2>
          {g?.offices.map((o) => (
            <Link className="record" key={o.role} to={link(1)}>
              {o.role === 1 ? l('technical') : 'G1'}{' '}
              <code title={o.holder}>
                {o.holder.slice(0, 10)}…{o.holder.slice(-8)}
              </code>
            </Link>
          ))}
          {g && g.offices.length > 1 && g.offices[0]?.holder === g.offices[1]?.holder && (
            <p>{l('combined')}</p>
          )}
        </article>
      </div>
      <details>
        <summary>{l('source')}</summary>
        <Facts
          rows={[
            [l('world'), pin.root.origin],
            [l('registry'), pin.root.address],
            [l('residentProgram'), pin.birth],
            ['Vara DEV', pin.network],
            ['ABI / Deployment', pin.abi + ' / ' + pin.deployment],
            [l('hash'), s.hash],
            ['RPC', 'ws://127.0.0.1:9944'],
          ]}
        />
      </details>
    </>
  )
}

async function connect(pin: Pin) {
  const url = new URL('./council.browser.mjs', document.baseURI)
  const sdk: CouncilSDK = await import(/* @vite-ignore */ url.href)
  return sdk.open(pin)
}

const refreshInterval = 12_000

function Connected({ t, section, locale, pin }: { pin: Pin } & Props) {
  const [params, setParams] = useSearchParams()
  const at = params.get('at')
  const [auto, setAuto] = useState(true)
  const connection = useRef<CouncilClient | null>(null)
  const [epoch, setEpoch] = useState(0)
  const l = translator(locale)
  useEffect(
    () => () => {
      connection.current?.close()
      connection.current = null
    },
    [],
  )
  const query = useQuery<World>({
    queryKey: ['snapshot', pin.network, pin.root.origin, pin.block, pin.abi, at],
    queryFn: async ({ signal }) => {
      let client = connection.current
      const stopped = AbortSignal.any([signal, AbortSignal.timeout(refreshInterval)])
      const read = async () => {
        client ??= await connect(pin)
        if (stopped.aborted) {
          client.close()
          throw Error('CLOSED')
        }
        connection.current = client
        return client.snapshot(at ?? undefined)
      }
      // An interrupted WebSocket handshake may leave the SDK promise pending.
      const interrupted = new Promise<never>((_, reject) => {
        if (stopped.aborted) reject(stopped.reason)
        else stopped.addEventListener('abort', () => reject(stopped.reason), { once: true })
      })
      try {
        return await Promise.race([read(), interrupted])
      } catch (e) {
        if (client && client === connection.current && !signal.aborted) {
          client.close()
          connection.current = null
          setEpoch((n) => n + 1)
        }
        throw e
      }
    },
    refetchInterval: auto && at === null ? refreshInterval : false,
    retry: at === null ? 1 : false,
    retryDelay: 1800,
    refetchOnWindowFocus: at === null,
  })
  function link(id: number, fields: Record<string, string | number> = {}) {
    const next = new URLSearchParams()
    if (id) next.set('section', String(id))
    next.set('world', pin.root.origin)
    if (at !== null) next.set('at', at)
    for (const [key, value] of Object.entries(fields)) next.set(key, String(value))
    return '/project' + (next.size ? '?' + next.toString() : '')
  }
  const s = query.data
  const disconnected = query.isError || query.failureCount > 0
  const client = connection.current
  const view = s && client ? { s, pin, client, l, params, link } : null
  function snapshotLink(hash?: string) {
    const next = new URLSearchParams(params)
    next.set('world', pin.root.origin)
    next.delete('duties')
    if (hash) next.set('at', hash)
    else next.delete('at')
    return '/project?' + next
  }
  const refresh = () => void query.refetch({ cancelRefetch: false })
  return (
    <section className="dashboard wrap">
      <div className="dashline">
        <h1>{t.project.sections[section]![0]}</h1>
        <div className="commands">
          <select
            aria-label={l('world')}
            value={pin.root.origin}
            onChange={(event) => {
              setParams({ section: String(section), world: event.target.value })
            }}
          >
            {worlds.map((w) => (
              <option key={w.root.origin} value={w.root.origin}>
                Vara DEV / {w.root.origin.slice(2, 10)}
              </option>
            ))}
          </select>
          {at !== null ? (
            <Link to={snapshotLink()}>{l('latest')}</Link>
          ) : (
            <label>
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
              {l('live')}
            </label>
          )}
          <button type="button" onClick={refresh} disabled={query.isFetching}>
            <RefreshCw size={16} />
            {l('refresh')}
          </button>
        </div>
      </div>
      {disconnected && <p role="alert">{at === null && auto ? l('offline') : l('old')}</p>}
      {!s && !disconnected && <p role="status">{t.loading}</p>}
      {s && (
        <div className="finality">
          <span>
            {!disconnected && <ShieldCheck size={17} />}
            {l('final')}
          </span>
          <span>
            {l('native')} {s.native}
          </span>
          <span>Gear {s.gear}</span>
          {at !== null ? (
            <strong>{l('archived')}</strong>
          ) : (
            <Link to={snapshotLink(s.hash)}>{l('pin')}</Link>
          )}
          <time>{new Date(query.dataUpdatedAt).toLocaleTimeString(locale)}</time>
          <code title={s.hash}>
            {s.hash.slice(0, 12)}…{s.hash.slice(-8)}
          </code>
        </div>
      )}
      {view && at === null && !disconnected && (
        <Duties key={epoch} view={view} t={t} refresh={refresh} />
      )}
      {section === 5 && (
        <article>
          <p>{t.project.sections[5][1]}</p>
          {topics[locale][5].map(([name, rule], i) => (
            <details key={i} open={params.get('item') === String(i)}>
              <summary>{name}</summary>
              <p>{rule}</p>
            </details>
          ))}
        </article>
      )}
      {view && (
        <>
          <Inclusion view={view} />
          {section === 0 && <Overview view={view} t={t} />}
          {section === 4 && <LandView view={view} />}
          {(section === 1 || section === 2) && <GovernanceView view={view} roles={section === 1} />}
          {section === 3 && <FinanceView view={view} />}
        </>
      )}
    </section>
  )
}

function Session(props: Props & { pin: Pin }) {
  const [cache] = useState(
    () => new QueryClient({ defaultOptions: { queries: { gcTime: 30000, retry: false } } }),
  )
  return (
    <QueryClientProvider client={cache}>
      <Connected {...props} />
    </QueryClientProvider>
  )
}

export default function Dashboard(props: Props) {
  const [params] = useSearchParams()
  const world = params.get('world')
  const pin = world ? worlds.find((w) => w.root.origin === world) : worlds[0]
  if (!pin)
    return (
      <div className="dashboard wrap">
        <p role="alert">{props.t.status}</p>
        <Link to="/project">{props.t.project.name}</Link>
      </div>
    )
  return <Session {...props} key={pin.root.origin + ':' + (params.get('at') ?? 'live')} pin={pin} />
}
