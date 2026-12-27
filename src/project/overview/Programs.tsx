import { programs, type ExplorerMethod } from '@myaiworld/vara/council'
import { ArrowUpRight, ChevronDown, CodeXml } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { View } from '../session/view'
import { PublicId } from '../ui/Facts'
import { programGuide } from './programCopy'

type Method = Pick<ExplorerMethod, 'role' | 'id' | 'address' | 'kind'>

// Code IDs identify code, not instances. Only matching catalog entries can supply a Program ID.
export function programMetadata(role: number, catalog: readonly Method[] = []) {
  const methods = catalog.filter((row) => row.role === role)
  if (!methods.length) return
  const address = methods[0]!.address
  const consistent = address && /^0x[0-9a-f]{64}$/i.test(address) &&
    !/^0x0+$/i.test(address) && methods.every((row) => row.address === address)
  const count = (kind: 'read' | 'write') =>
    new Set(methods.filter((row) => row.kind === kind).map((row) => row.id)).size
  return {
    address: consistent ? address : undefined,
    reads: count('read'),
    writes: count('write'),
  }
}

type Program = ReturnType<typeof programs>[number]
type Props = { view: Pick<View, 'pin' | 'client' | 'locale' | 'l' | 'link'> }

function ProgramCard({ view, program }: Props & { program: Program }) {
  const { l, pin, locale, link, client } = view
  const { role, id, label, code, section } = program
  const { name, description, icon: Icon, tone } = programGuide(id, label, locale)
  const meta = programMetadata(role, client.catalog)
  const abi = Number.isSafeInteger(pin.abi) && pin.abi > 0 ? pin.abi : l('programUnverified')
  return (
    <article className="program-card" data-program={id} data-tone={tone}>
      <div className="program-title">
        <span className="program-icon"><Icon size={22} aria-hidden /></span>
        <div>
          <h3>{name}</h3>
          {name !== label && <small lang="en">{label}</small>}
        </div>
        <span className="program-abi">ABI {abi}</span>
      </div>
      <p>{description}</p>
      <div className="program-id" role="group" aria-label={label + ' Program ID'}>
        <span>Program ID</span>
        {meta?.address ? <PublicId value={meta.address} l={l} /> : <strong>{l('programUnverified')}</strong>}
      </div>
      <details>
        <summary>
          <CodeXml size={16} aria-hidden /> {l('programCode')} <ChevronDown size={14} aria-hidden />
        </summary>
        <div className="program-id" role="group" aria-label={label + ' Code ID'}>
          <span>Code ID</span>
          <PublicId value={code} l={l} />
        </div>
        <div className="program-fields">
          <span>{l('programModule')} <b>{id}</b></span>
          <span>{l('programRole')} <b>{role}</b></span>
        </div>
      </details>
      <div className="program-actions">
        <div className="program-stats">
          <span>{l('programRead')} <b>{meta?.reads ?? '—'}</b></span>
          <span>{l('programWrite')} <b>{meta?.writes ?? '—'}</b></span>
        </div>
        {meta && (
          <Link
            to={link(section, { program: id === 'unknown' ? role : id })}
            aria-label={l('programOpen') + ' · ' + label}
          >
            {l('programOpen')} <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </article>
  )
}

export function Programs({ view }: Props) {
  const rows = programs(view.pin)
  return (
    <section className="deployed-programs" aria-labelledby="programs-title">
      <h2 id="programs-title">{view.l('programs')} <span>{rows.length}</span></h2>
      <p>{view.l('programHint')}</p>
      <div className="program-grid">
        {rows.map((program) => (
          <ProgramCard key={program.role} view={view} program={program} />
        ))}
      </div>
    </section>
  )
}
