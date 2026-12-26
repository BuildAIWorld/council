import { rehearsal } from './liveProject'
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { managed, managementCopy } from './managementCopy'
import type { Label } from './dashboardCopy'
import { BookOpen, ChevronRight, Search } from 'lucide-react'
import type {
  CouncilClient,
  Explorer,
  ExplorerField,
  ExplorerMethod,
  ExplorerValue,
  MethodKind,
} from '@myaiworld/vara/council'
import { messages, type Locale } from './i18n'
import type { View } from './WorldViews'
import { copy, fieldName } from './explorerCopy'
import { nested } from '@myaiworld/vara/council'
import { resultName } from './explorerResults'
import { explorerStyles } from './explorerStyles'

type Props = { view: View; locale: Locale; section: number }
type Detail = Pick<Props, 'view' | 'locale'> & { row: ExplorerMethod }
const kinds: MethodKind[] = ['read', 'write', 'game', 'callback', 'constructor', 'deployment']
function Input({ field, locale }: { field: ExplorerField; locale: Locale }) {
  const { name, type } = field
  const t = copy(locale)
  const { optional, input } = field
  const placeholder =
    input === 'account'
      ? '0x… (32 B)'
      : optional
        ? t('optional')
        : input === 'plots'
          ? '1, 2, 3'
          : input === 'route'
            ? 'WENS'
            : type
  return (
    <label
      className={input === 'account' || input === 'plots' || input === 'route' ? 'wide' : undefined}
    >
      {fieldName(locale, name)}
      {input === 'boolean' ? (
        <select name={name}>
          <option value="false">{t('no')}</option>
          <option value="true">{t('yes')}</option>
        </select>
      ) : input === 'office' ? (
        <select name={name}>
          <option value="1">1 · {t('tech')}</option>
          <option value="2">2 · G1</option>
        </select>
      ) : (
        <input
          name={name}
          required={!optional}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          defaultValue={field.initial}
          inputMode={field.numeric ? 'numeric' : 'text'}
          maxLength={field.maxLength}
        />
      )}
    </label>
  )
}

type ResultProps = {
  value: ExplorerValue
  names?: string
  locale: Locale
  empty: string
  rows?: boolean
}
export function ExplorerResult({ value, names, locale, empty, rows }: ResultProps) {
  if (value === null || (Array.isArray(value) && !value.length)) return <span>{empty}</span>
  if (!Array.isArray(value))
    return <bdi>{typeof value === 'boolean' ? copy(locale)(value ? 'yes' : 'no') : value}</bdi>
  if (rows)
    return (
      <ol>
        {value.map((item, i) => (
          <li key={i}>
            <ExplorerResult value={item} names={names} locale={locale} empty={empty} />
          </li>
        ))}
      </ol>
    )
  const keys = names?.split(' ')
  return (
    <dl>
      {value.map((item, i) => {
        const name = keys?.[i]
        const many = name && ['inbox', 'orders', 'people', 'ballots', 'payments'].includes(name)
        return (
          <Fragment key={i}>
            <dt>{name ? resultName(locale, name) : `#${i + 1}`}</dt>
            <dd>
              <ExplorerResult
                value={item}
                names={name ? nested[name] : undefined}
                rows={!!many}
                locale={locale}
                empty={empty}
              />
            </dd>
          </Fragment>
        )
      })}
    </dl>
  )
}

type Response = {
  native: number
  at: string
  client: CouncilClient
  value?: ExplorerValue
  error?: string
  busy?: boolean
}
function Query({ view, locale, row }: Detail) {
  const t = copy(locale)
  const { client, s, l } = view
  const [response, setResponse] = useState<Response>()
  const request = useRef(0)
  const current = response && response.client === client ? response : undefined
  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = ++request.current
    const at = s.hash
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    setResponse({ at, native: s.native, client, busy: true })
    try {
      if (!client.inspect) throw Error('EXPLORER_UNAVAILABLE')
      const value = await client.inspect(at, row.id, values)
      if (request.current === id) setResponse({ at, native: s.native, client, value })
    } catch (error) {
      const invalid = error instanceof Error && error.message.match(/^EXPLORER_INPUT:(\w+)$/)?.[1]
      if (request.current === id)
        setResponse({ at, native: s.native, client, error: invalid || 'failed' })
    }
  }
  return (
    <>
      {row.hint === 'projection' && <p>{t('projection')}</p>}
      {row.hint === 'conversation' && <p>{t('conversation')}</p>}
      <form
        onSubmit={run}
        onChange={() => {
          request.current++
          setResponse(undefined)
        }}
      >
        {row.fields.map((field) => (
          <Input key={field.name} field={field} locale={locale} />
        ))}
        <button type="submit" disabled={current?.busy}>
          <Search size={16} aria-hidden />
          {t(current?.busy ? 'busy' : 'run')}
        </button>
      </form>
      <div aria-live="polite" aria-busy={!!current?.busy}>
        {current?.error && (
          <p role="alert">
            {current.error === 'failed'
              ? t('failed')
              : `${t('invalid')}: ${fieldName(locale, current.error)}`}
          </p>
        )}
        {current?.value !== undefined && (
          <div className="cx-result">
            <h3>
              {t('result')} · #{current.native} {current.at !== s.hash && `· ${l('archived')}`}
            </h3>
            <code>{current.at}</code>
            {row.wideAmounts && <small>{t('units')} · 10¹² = 1 TVARA</small>}
            <ExplorerResult
              value={current.value}
              names={row.columns}
              rows={row.list}
              locale={locale}
              empty={l('empty')}
            />
          </div>
        )}
      </div>
    </>
  )
}

const standardForms = new Set([
  'appoint',
  'resign',
  'cancel',
  'finish',
  'grant',
  'revoke',
  'technical',
  'approve',
  'joint',
  'execute',
  'relay',
])

function Entries({ view, locale, row }: Detail) {
  const t = copy(locale)
  const m = managementCopy(messages[locale])
  const { pin, params, l, link, s } = view
  if (row.kind === 'deployment' || row.kind === 'constructor') return <p>{t('deploymentNote')}</p>
  if (row.kind === 'callback')
    return (
      <p>
        {t('blocked')}: {row.source} · {t('unavailable')}
      </p>
    )
  if (!row.address) return <p>{t('unavailable')}</p>
  if (row.kind === 'game' && rehearsal)
    return (
      <p>
        {t('gameLink')} · {t('unavailable')}
      </p>
    )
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
          const label = managed(action)
            ? m(action)
            : standardForms.has(action)
              ? l(action as Label)
              : null
          if (!label || reason)
            return (
              <span key={action}>
                {label ?? action} · {t('unavailable')}
              </span>
            )
          return (
            <Link
              key={action}
              to={link(row.section, { duties: 1, action, ledger: row.program })}
              onClick={() =>
                requestAnimationFrame(() => document.querySelector('.duties')?.scrollIntoView())
              }
            >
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
