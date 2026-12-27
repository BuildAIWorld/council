import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { managed, managementCopy } from '@/project/duties/managementCopy'
import { taskName } from '../duties/tasks'
import { BookOpen, ChevronRight } from 'lucide-react'
import type { Explorer, ExplorerMethod, MethodKind } from '@myaiworld/vara/council'
import { messages, type Locale } from '@/shared/i18n'
import type { View } from '@/project/session/view'
import { copy, fieldName } from './explorerCopy'
import { explorerStyles } from './explorerStyles'
import { Query } from './Query'

type Props = { view: View; locale: Locale; section: number }
type Detail = Pick<Props, 'view' | 'locale'> & { row: ExplorerMethod }
const kinds: MethodKind[] = ['read', 'write', 'game', 'callback', 'constructor', 'deployment']
function Entries({ view, locale, row }: Detail) {
  const t = copy(locale)
  const m = managementCopy(messages[locale])
  const { params, l, link, s } = view
  if (row.kind === 'deployment' || row.kind === 'constructor') return <p>{t('deploymentNote')}</p>
  if (row.kind === 'callback')
    return (
      <p>
        {t('blocked')}: {row.source} · {t('unavailable')}
      </p>
    )
  if (!row.address) return <p>{t('unavailable')}</p>
  if (row.kind === 'game')
    return (
      <a href="http://127.0.0.1:4177/#/vara" rel="noreferrer" target="_blank">
        {t('gameLink')} ↗
      </a>
    )
  const reason = params.has('at')
    ? t('historical')
    : !s.capabilities?.management
      ? l('readOnlyWorld')
      : !s.governance || s.governance.missing.length
        ? l('error')
        : !row.actions.length
          ? t('unavailable')
          : null
  return (
    <>
      <p>{reason ?? t('actions')}</p>
      {row.actions.includes('relay') && <p>{t('relay')}</p>}
      {row.actions.some((action) => action === 'closeAction' || action === 'retryPayment') && (
        <p>
          {m('ledgerRole')}: <strong>{row.program}</strong>
        </p>
      )}
      <div className="commands">
        {row.actions.map((action) => {
          const task = taskName(action)
          const label = task ? (managed(task) ? m(task) : l(task)) : undefined
          if (
            !task ||
            !label ||
            reason ||
            !view.writable ||
            !view.permissions?.actions.includes(task)
          )
            return (
              <span key={action}>
                {label ?? action} · {t('unavailable')}
              </span>
            )
          return (
            <Link key={action} to={link(row.section, { duties: 1, action, ledger: row.program })}>
              {l('my')} · {label} →
            </Link>
          )
        })}
      </div>
    </>
  )
}

function MethodDetail({ view, locale, row }: Detail) {
  const t = copy(locale)
  const section = messages[locale].project.sections[row.section]![0]
  const { kind } = row
  return (
    <section className="cx-detail" aria-label={row.method}>
      <small>
        {row.program} / {section} · {t(kind)}
      </small>
      <h3>{row.method}</h3>
      <code>{row.address ?? t('offline')}</code>
      <details>
        <summary>{view.l('source')} · ABI</summary>
        <code>
          {row.method}({row.signature}){row.output && ` → ${row.output}`}
        </code>
        <p>{view.l('hash')}</p>
        <code>{view.s.hash}</code>
      </details>
      {kind === 'read' ? (
        row.address && <Query view={view} row={row} locale={locale} />
      ) : (
        <Entries view={view} row={row} locale={locale} />
      )}
    </section>
  )
}

function Catalog({
  view,
  locale,
  section,
  catalog,
  requested,
}: Props & Pick<Explorer, 'catalog'> & { requested?: string }) {
  const panel = useRef<HTMLElement>(null)
  const [program, setProgram] = useState(requested ?? '')
  const [scope, setScope] = useState(!requested)
  useEffect(() => {
    if (!requested) return
    const frame = requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true })
      panel.current?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [requested])
  const [kind, setKind] = useState('')
  const [term, setTerm] = useState('')
  const [selected, select] = useState('')
  const t = copy(locale)
  const programs = [...new Set(catalog.map((row) => row.program))]
  const words = term.trim().toLowerCase().split(/\s+/)
  const matches = catalog.filter((row) => {
    if (
      (scope && row.section !== section) ||
      (program && program !== row.program) ||
      (kind && kind !== row.kind)
    )
      return false
    const text = [
      row.id,
      row.address,
      row.signature,
      row.source,
      ...row.actions,
      t(row.kind),
      row.address ? '' : t('offline'),
      ...row.fields.map((f) => fieldName(locale, f.name)),
    ]
      .join(' ')
      .toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const active =
    matches.find((row) => row.id === selected) ??
    matches.find((row) => row.preferred && row.section === section && row.address) ??
    matches.find((row) => row.kind === 'read' && row.address) ??
    matches[0]
  return (
    <article ref={panel} tabIndex={-1} aria-label={t('title')} className="contract-explorer">
      <style>{explorerStyles}</style>
      <div className="dashline">
        <h2>
          <BookOpen aria-hidden size={22} /> {t('title')}
        </h2>
        <span role="status">
          {t('methods')} · {matches.length} / {catalog.length}
        </span>
      </div>
      <p>{t('readonly')}</p>
      <div className="cx-filters">
        <input
          type="search"
          value={term}
          placeholder={t('search')}
          aria-label={t('search')}
          onChange={(e) => {
            setTerm(e.target.value)
            if (e.target.value) setScope(false)
          }}
        />
        <select
          aria-label={t('all')}
          value={scope ? 'section' : 'all'}
          onChange={(e) => setScope(e.target.value === 'section')}
        >
          <option value="section">{t('scope')}</option>
          <option value="all">{t('all')}</option>
        </select>
        <select
          aria-label={t('programs')}
          value={program}
          onChange={(e) => {
            setProgram(e.target.value)
            setScope(false)
          }}
        >
          <option value="">{t('programs')}</option>
          {programs.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select aria-label={t('kinds')} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">{t('kinds')}</option>
          {kinds.map((k) => (
            <option value={k} key={k}>
              {t(k)}
            </option>
          ))}
        </select>
      </div>
      {active ? (
        <div className="cx-grid">
          <div className="cx-list" role="group" aria-label={t('methods')}>
            {matches.map((row) => (
              <button
                key={row.id}
                type="button"
                aria-pressed={row === active}
                onClick={() => select(row.id)}
              >
                <span>
                  <small>
                    {row.program} · {row.address ? t(row.kind) : t('offline')}
                  </small>
                  {row.method}
                </span>
                <ChevronRight aria-hidden size={16} />
              </button>
            ))}
          </div>
          <MethodDetail key={active.id} view={view} locale={locale} row={active} />
        </div>
      ) : (
        <div className="dashline">
          <p>{view.l('empty')}</p>
          <button
            type="button"
            onClick={() => {
              setTerm('')
              setProgram('')
              setScope(true)
              setKind('')
            }}
          >
            {t('reset')}
          </button>
        </div>
      )}
    </article>
  )
}

export function ContractExplorer(props: Props) {
  const client = props.view.client
  if (!client.catalog?.length) return <p>{props.view.l('none')}</p>
  const role = props.view.params.get('program')
  const requested = client.catalog.find(
    (row) => row.program === role || String(row.role) === role,
  )?.program
  if (requested) return <ProgramCatalog {...props} catalog={client.catalog} requested={requested} />
  return (
    <Catalog
      key={`${props.section}:${props.view.pin.root.origin}`}
      {...props}
      catalog={client.catalog}
    />
  )
}

function ProgramCatalog(props: Props & Pick<Explorer, 'catalog'> & { requested: string }) {
  const location = useLocation()
  return <Catalog key={`${location.key}:${props.requested}`} {...props} />
}
