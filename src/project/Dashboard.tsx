import './live.css'
import { Facts } from './ui/Facts'
import { useEffect, useState, useRef } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import {
  RefreshCw,
  ShieldCheck,
  Globe2,
  Landmark,
  ScrollText,
  Users,
  Map,
  MessagesSquare,
  Wallet,
} from 'lucide-react'
import type { Copy, Locale } from '@/shared/i18n'
import { permissions } from '@myaiworld/vara/council'
import { GuideHeading, GuideSearch } from '@/shared/PreviewGuide'
import { topics } from '@/shared/projectTopics'
import { target as configured } from '@/project/session/liveProject'
import { translator } from './dashboardCopy'
import { Diagnostics } from './explorer/Diagnostics'
import { useWallet } from './session/useWallet'
import { managementCopy } from '@/project/duties/managementCopy'
import { Duties } from '@/project/duties/Duties'
import { Inclusion } from '@/project/ui/Inclusion'
import { LandView } from '@/project/land/LandView'
import { FinanceView } from '@/project/finance/FinanceView'
import { Offices } from './offices/Offices'
import { GovernanceView } from '@/project/governance/GovernanceView'
import { Overview } from './overview/Overview'
import { useSnapshot } from './session/useSnapshot'
import type { View } from './session/view'
import type { Tracking } from './governance/RuleStatus'
const sectionIcons = [Globe2, Users, ScrollText, Landmark, Map, MessagesSquare]

type Target = NonNullable<typeof configured>
type Props = { t: Copy; locale: Locale; section: number; onManagement: (enabled: boolean) => void }

function Connected({ t, section, locale, target, onManagement }: { target: Target } & Props) {
  const [params] = useSearchParams()
  const at = params.get('at')
  const { query, auto, setAuto, client, epoch } = useSnapshot(target, at)
  const l = translator(locale)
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
  const canManage = !!client && !!s?.capabilities?.management && at === null && !disconnected
  const wallet = useWallet(canManage ? client : null)
  const base = s && client ? { s, pin: client.deployment, client, l, params, link } : null
  const [tracking, setTracking] = useState<View['tracking']>({})
  const activeLogin = useRef(wallet.login)
  useEffect(() => {
    activeLogin.current = wallet.login
    setTracking({})
    return () => {
      activeLogin.current = undefined
    }
  }, [wallet.login, epoch])
  const refresh = () => void query.refetch({ cancelRefetch: false })
  const view = base && {
    refresh,
    tracking: activeLogin.current === wallet.login ? tracking : undefined,
    track: (entry: Tracking) => {
      if (
        wallet.login &&
        activeLogin.current === wallet.login &&
        wallet.login.address === entry.preview.signer
      ) {
        setTracking((old) => ({
          ...old,
          [entry.preview.action === 'scheduleRules' ? 'rules' : 'limits']: entry,
        }))
      }
    },
    ...base,
    locale,
    writable: canManage,
    viewer: canManage ? wallet.login?.address : undefined,
    m: managementCopy(t),
    permissions: canManage && wallet.login ? permissions(base, wallet.login.address) : undefined,
  }
  useEffect(() => {
    onManagement(canManage)
    return () => onManagement(false)
  }, [canManage, onManagement])
  function snapshotLink(hash?: string) {
    const next = new URLSearchParams(params)
    next.set('world', target.world)
    for (const key of ['duties', 'action', 'role']) next.delete(key)
    if (hash) next.set('at', hash)
    else next.delete('at')
    return '/project?' + next
  }
  const refreshOption = (
    <label className="refresh-option">
      <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
      {l('live')}
    </label>
  )
  const dutyParams = new URLSearchParams(params)
  if (params.has('duties')) {
    for (const name of ['duties', 'action', 'role']) dutyParams.delete(name)
  } else dutyParams.set('duties', '1')
  return (
    <section className="dashboard wrap">
      <div className="dashline">
        <div className="section-heading">
          <span className="section-seal">
            <Icon size={25} />
          </span>
          <div>
            <small title={target.world} data-world={target.world}>
              VARA {target.environment.toUpperCase()} · ABI {target.abi}
            </small>
            <h1 id="chapter" tabIndex={-1}>
              {t.project.sections[section]![0]}
            </h1>
          </div>
        </div>
        <div className="commands" data-compact={!!view && at === null}>
          {section === 2 && s?.governance && params.get('tab') === 'rules' && (
            <strong className="rule-stage">G{s.governance.stage}</strong>
          )}
          {at !== null ? <Link to={snapshotLink()}>{l('latest')}</Link> : refreshOption}
          <button type="button" onClick={refresh} disabled={query.isFetching}>
            <RefreshCw size={16} />
            {l('refresh')}
          </button>
          {canManage && (
            <Link
              className="duty-link"
              aria-expanded={params.has('duties')}
              to={'/project?' + dutyParams}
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
        <div className="sync">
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
          {view && (
            <div className="source-details">
              <details>
                <summary>
                  <span>{l('source')}</span>
                  <span>
                    {l('ruleMore')}
                    {at === null && !auto ? ' · ' + l('live') + ' ✕' : ''}
                  </span>
                </summary>
                {at === null && refreshOption}
                <small className="sync-time">
                  {l('source')} · {new Date(query.dataUpdatedAt).toLocaleTimeString(locale)}
                </small>
                <Facts
                  rows={[
                    [l('native'), s.native],
                    ['Gear', s.gear],
                    [l('world'), view.pin.root.origin],
                    [l('registry'), view.pin.root.address],
                    [l('residentProgram'), view.pin.birth],
                    ['Vara', view.pin.network],
                    ['ABI / Deployment', view.pin.abi + ' / ' + view.pin.deployment],
                    [l('hash'), s.hash],
                    ['RPC', client?.target.rpc],
                  ]}
                />
              </details>
            </div>
          )}
        </div>
      )}
      {view && !view.s.capabilities?.management && (
        <p className="readonly-note">{l('readOnlyWorld')}</p>
      )}
      {view && canManage && (
        <Duties wallet={wallet} key={epoch} view={view} t={t} refresh={refresh} />
      )}
      {section === 5 && (
        <article>
          <p>{t.project.sections[5][1]}</p>
          <GuideHeading locale={locale} responses />
          <GuideSearch
            t={t}
            locale={locale}
            hall="project"
            section={5}
            linkItem={(item) => link(5, { item })}
          />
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
          {section === 1 && <Offices view={view} />}
          {section === 2 && <GovernanceView view={view} />}
          {section === 3 && <FinanceView view={view} />}
          <Diagnostics
            key={section + ':' + (params.get('program') ?? '')}
            view={view}
            locale={locale}
            section={section}
          />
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
  if (
    !configured ||
    (world !== null && world !== configured.world) ||
    params.getAll('world').length > 1
  )
    return (
      <div className="dashboard wrap">
        <p role="alert">{props.t.status}</p>
        <Link to="/project">{props.t.project.name}</Link>
      </div>
    )
  return (
    <Session
      {...props}
      key={configured.world + ':' + (params.get('at') ?? 'live')}
      target={configured}
    />
  )
}
