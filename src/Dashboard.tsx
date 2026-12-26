import { createCouncilClient, programs, officeName } from '@myaiworld/vara/council'
import { useEffect, useRef, useState } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Globe2,
  Landmark,
  ScrollText,
  Users,
  Map,
  MessagesSquare,
  Layers,
  Wallet,
} from 'lucide-react'
import type { Copy, Locale } from './i18n'
import type { Action, World } from '@myaiworld/vara/council'
import { topics } from './projectTopics'
import { selection, target as configured } from './liveProject'
import { translator } from './dashboardCopy'
import { ContractExplorer } from './ContractExplorer'
import { managed, managementCopy } from './managementCopy'
import { Duties } from './Duties'
import {
  Inclusion,
  LandView,
  FinanceView,
  GovernanceView,
  Status,
  Facts,
  Progress,
  Observation,
  motionName,
  Rules,
  type View,
} from './WorldViews'

const sectionIcons = [Globe2, Users, ScrollText, Landmark, Map, MessagesSquare]

type Target = NonNullable<typeof configured>
type Props = { t: Copy; locale: Locale; section: number; onManagement: (enabled: boolean) => void }

function Overview({ view, t, rpc }: { view: View; t: Copy; rpc: string }) {
  const { s, pin, l, link } = view
  const g = s.governance
  const center = s.origins[0]!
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
            [3, l('received'), s.funds?.received],
            [
              3,
              s.vault ? l('vaultTitle') + ' · ' + l('spendable') : l('free'),
              s.vault?.available ?? s.finance?.free,
            ],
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
          <Observation view={view} x={center.x} z={center.z} />
          <Rules view={view} />
        </article>
        <article>
          <h2>{l('programs')}</h2>
          <div className="program-strip">
            {programs(pin).map(({ code, id, section: to, label: name }) => {
              return (
                <Link key={code} to={link(to, { program: id })} title={code}>
                  <Layers size={14} />
                  {name}
                </Link>
              )
            })}
          </div>
          {s.capabilities?.management && (
            <>
              <h2>{l('motions')}</h2>
              {!g || g.missing.length
                ? l('error')
                : !g.motions.length
                  ? l('empty')
                  : g.motions.slice(0, 3).map((m) => (
                      <Link key={m.id} className="record" to={link(2, { id: m.id })}>
                        #{m.id} {motionName(l, m.action)} <Status record={m} view={view} />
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
                    {l('native')} {a.ready ?? '—'}
                  </span>
                </Link>
              ))}
              <h2>{t.project.sections[1][0]}</h2>
              {g?.offices.map((o) => (
                <Link className="record" key={o.role} to={link(1)}>
                  {officeName(o.role) === 'technical'
                    ? l('technical')
                    : officeName(o.role) === 'leader'
                      ? 'G1'
                      : '—'}{' '}
                  <code title={o.holder}>
                    {o.holder.slice(0, 10)}…{o.holder.slice(-8)}
                  </code>
                </Link>
              ))}
              {g && g.offices.length > 1 && g.offices[0]?.holder === g.offices[1]?.holder && (
                <p>{l('combined')}</p>
              )}
            </>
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
            ['Vara', pin.network],
            ['ABI / Deployment', pin.abi + ' / ' + pin.deployment],
            [l('hash'), s.hash],
            ['RPC', rpc],
          ]}
        />
      </details>
    </>
  )
}

async function connect() {
  if (import.meta.env.MODE !== 'council') throw Error('LOCAL_ONLY')
  return createCouncilClient(selection)
}

const shortcuts: readonly Action[][] = [
  ['grant', 'scheduleRules', 'deposit'],
  ['appoint', 'transferReview', 'finish'],
  [
    'scheduleLimits',
    'proposeLimits',
    'scheduleRules',
    'grant',
    'approve',
    'execute',
    'voteMotion',
    'lockStake',
    'voteStage',
  ],
  ['deposit', 'spend', 'scheduleBurn', 'confirmBurn', 'pay', 'retryPayment'],
  ['recoverBirth', 'resumePurchase', 'deliverStock', 'closeAction'],
  [],
]

function Shortcuts({
  view: { s, link, l },
  section,
  t,
}: { view: View } & Pick<Props, 'section' | 't'>) {
  const m = managementCopy(t)
  const items = shortcuts[section]!.filter((action) =>
    action === 'scheduleLimits' || action === 'proposeLimits'
      ? s.limits &&
        !s.limits.next &&
        s.limitNotice &&
        (action === 'scheduleLimits' ? s.governance?.stage === 1 : (s.governance?.stage ?? 0) >= 2)
      : action === 'voteMotion'
        ? s.governance?.stage === 3 && s.governance.latest
        : action === 'scheduleRules'
          ? s.capabilities?.scheduleRules
          : s.vault || !['deposit', 'spend', 'scheduleBurn', 'confirmBurn'].includes(action),
  )
  if (!items.length || !s.governance || s.governance.missing.length) return null
  return (
    <nav className="quick-actions" aria-label={l('quickActions')}>
      <strong>{l('quickActions')}</strong>
      {items.map((action) => (
        <Link key={action} to={link(section, { duties: 1, action })}>
          {managed(action) ? m(action) : l(action)}
          <ChevronRight size={15} />
        </Link>
      ))}
    </nav>
  )
}

const refreshInterval = 12_000

function Connected({ t, section, locale, target, onManagement }: { target: Target } & Props) {
  const [params] = useSearchParams()
  const at = params.get('at')
  const [auto, setAuto] = useState(true)
  const connection = useRef<Awaited<ReturnType<typeof connect>> | null>(null)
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
    queryKey: ['snapshot', target.genesis, target.first, target.world, target.registry, target.abi, at],
    queryFn: async ({ signal }) => {
      let client = connection.current
      const stopped = AbortSignal.any([signal, AbortSignal.timeout(refreshInterval)])
      const read = async () => {
        client ??= await connect()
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
    next.set('world', target.world)
    if (at !== null) next.set('at', at)
    for (const [key, value] of Object.entries(fields)) next.set(key, String(value))
    return '/project' + (next.size ? '?' + next.toString() : '')
  }
  const s = query.data
  const Icon = sectionIcons[section]!
  const disconnected = query.isError || query.failureCount > 0
  const client = connection.current
  const view = s && client ? { s, pin: client.deployment, client, l, params, link } : null
  const canManage = !!view?.s.capabilities?.management && at === null && !disconnected
  useEffect(() => {
    onManagement(canManage)
    return () => onManagement(false)
  }, [canManage, onManagement])
  function snapshotLink(hash?: string) {
    const next = new URLSearchParams(params)
    next.set('world', target.world)
    next.delete('duties')
    if (hash) next.set('at', hash)
    else next.delete('at')
    return '/project?' + next
  }
  const refresh = () => void query.refetch({ cancelRefetch: false })
  return (
    <section className="dashboard wrap">
      <div className="dashline">
        <div className="section-heading">
          <span className="section-seal">
            <Icon size={25} />
          </span>
          <div>
            <small>VARA {target.environment.toUpperCase()} · ABI {target.abi}</small>
            <h1>{t.project.sections[section]![0]}</h1>
          </div>
        </div>
        <div className="commands">
          <span aria-label={l('world')} title={target.world} data-world={target.world}>
            Vara {target.environment.toUpperCase()} / {target.world.slice(2, 10)}
          </span>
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
          {canManage && (
            <Link
              className="duty-link"
              aria-expanded={params.has('duties')}
              to={link(section, params.has('duties') ? {} : { duties: 1 })}
            >
              <Wallet size={17} />
              {l('my')}
            </Link>
          )}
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
      {view && !view.s.capabilities?.management && (
        <p className="readonly-note">{l('readOnlyWorld')}</p>
      )}
      {view && canManage && (
        <>
          <Shortcuts view={view} section={section} t={t} />
          <Duties key={epoch} view={view} t={t} refresh={refresh} />
        </>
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
          {section === 0 && <Overview view={view} t={t} rpc={view.client.target.rpc} />}
          {section === 4 && <LandView view={view} />}
          {(section === 1 || section === 2) && <GovernanceView view={view} roles={section === 1} />}
          {section === 3 && <FinanceView view={view} />}
          <ContractExplorer key={section} view={view} locale={locale} section={section} />
        </>
      )}
    </section>
  )
}

function Session(props: Props & { target: Target }) {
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
  if (!configured || (world !== null && world !== configured.world) || params.getAll('world').length > 1)
    return (
      <div className="dashboard wrap">
        <p role="alert">{props.t.status}</p>
        <Link to="/project">{props.t.project.name}</Link>
      </div>
    )
  return <Session {...props} key={configured.world + ':' + (params.get('at') ?? 'live')} target={configured} />
}
