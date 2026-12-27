import './live.css'
import { createPortal } from 'react-dom'
import { ChainMenu } from './ui/ChainMenu'
import { ProjectLoading } from './ui/ProjectLoading'
import { useEffect, useState, useRef } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Globe2, Landmark, ScrollText, Users, Map, MessagesSquare } from 'lucide-react'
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
import { Overview, OverviewStatus } from './overview/Overview'
import { useSnapshot } from './session/useSnapshot'
import type { View } from './session/view'
import type { Tracking } from './governance/RuleStatus'
const sectionIcons = [Globe2, Users, ScrollText, Landmark, Map, MessagesSquare]

type Target = NonNullable<typeof configured>
type Props = {
  walletSlot?: HTMLElement | null
  chainSlot?: HTMLElement | null
  t: Copy
  locale: Locale
  section: number
  onManagement: (enabled: boolean) => void
}

function Connected({
  chainSlot,
  walletSlot,
  t,
  section,
  locale,
  target,
  onManagement,
}: { target: Target } & Props) {
  const [params] = useSearchParams()
  const at = params.get('at')
  const session = useSnapshot(target, at)
  const { query, auto, client, epoch } = session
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
  // A failed refresh closes the socket. Keep the verified public rules and cached reads visible.
  const rulesOffline = disconnected && section === 2 && params.get('tab') === 'rules'
  const reader = rulesOffline ? session.lastVerified : client
  const base = s && reader ? { s, pin: reader.deployment, client: reader, l, params, link } : null
  const [tracking, setTracking] = useState<View['tracking']>({})
  const activeSelection = useRef(wallet.selection)
  useEffect(() => {
    activeSelection.current = wallet.selection
    setTracking({})
    return () => {
      activeSelection.current = undefined
    }
  }, [wallet.selection, epoch])
  const refresh = () => void query.refetch({ cancelRefetch: false })
  const view = base && {
    refresh,
    tracking: activeSelection.current === wallet.selection ? tracking : undefined,
    track: (entry: Tracking) => {
      if (
        wallet.selection &&
        activeSelection.current === wallet.selection &&
        wallet.selection.address === entry.preview.signer
      ) {
        setTracking((old) => ({
          ...old,
          [entry.preview.action === 'scheduleRules' ? 'rules' : 'limits']: entry,
        }))
      }
    },
    ...base,
    locale,
    disconnected,
    paused: !auto,
    writable: canManage,
    viewer: canManage ? wallet.selection?.address : undefined,
    m: managementCopy(t),
    permissions:
      canManage && wallet.selection ? permissions(base, wallet.selection.address) : undefined,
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
  return (
    <section className="dashboard wrap">
      {chainSlot &&
        createPortal(
          <ChainMenu
            session={session}
            target={target}
            at={at}
            snapshotLink={snapshotLink}
            l={l}
            locale={locale}
            loading={t.loading}
            refresh={refresh}
          />,
          chainSlot,
        )}
      {!s && !disconnected ? (
        <ProjectLoading label={t.loading} />
      ) : (
        <div className="dashline">
          <div className="section-heading">
            <span className="section-seal">
              <Icon size={22} />
            </span>
            <h1 id="chapter" tabIndex={-1}>
              {t.project.sections[section]![0]}
            </h1>
            {section === 2 && s?.governance && params.get('tab') === 'rules' && (
              <strong className="rule-stage">G{s.governance.stage}</strong>
            )}
          </div>
          {section === 0 && view && <OverviewStatus view={view} />}
        </div>
      )}
      {at !== null && (
        <p className="readonly-note">
          {l('archived')} · <Link to={snapshotLink()}>{l('latest')}</Link>
        </p>
      )}
      {disconnected && <p role="alert">{at === null && auto ? l('offline') : l('old')}</p>}
      {view && !view.s.capabilities?.management && (
        <p className="readonly-note">{l('readOnlyWorld')}</p>
      )}
      {view && canManage && (
        <Duties
          walletSlot={walletSlot}
          wallet={wallet}
          key={epoch}
          view={view}
          t={t}
          refresh={refresh}
        />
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
          {!rulesOffline && <Inclusion view={view} />}
          {section === 0 && <Overview view={view} t={t} />}
          {section === 4 && <LandView view={view} />}
          {section === 1 && <Offices view={view} />}
          {section === 2 && <GovernanceView view={view} />}
          {section === 3 && <FinanceView view={view} />}
          {!rulesOffline && (
            <Diagnostics
              key={section + ':' + (params.get('program') ?? '')}
              view={view}
              locale={locale}
              section={section}
            />
          )}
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
