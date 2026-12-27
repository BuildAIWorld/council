import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { View } from '../session/view'
import { Facts } from '../ui/Facts'
import { Evidence } from '../ui/Evidence'
import { fees, periods } from './parameters'

export function Rules({
  view: { s, l, m, link },
  expanded = false,
}: {
  view: View
  expanded?: boolean
}) {
  const r = s.rules
  return (
    <>
      <h2>
        {l('rules')} <small>v{r.version}</small>
      </h2>
      <table className="prices">
        <thead>
          <tr>
            <th>{l('action')}</th>
            <th>TVARA</th>
            {expanded && <th>{m('burn')} · bps</th>}
          </tr>
        </thead>
        <tbody>
          {fees.map((key, i) => (
            <tr key={key}>
              <th scope="row">{l(key === 'travel' ? 'travelBase' : key)}</th>
              <td>{r[key] || l('unquoted')}</td>
              {expanded && <td>{r.burns?.[i] ?? '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {expanded ? (
        <>
          <h3>{m('windows')} · Gear</h3>
          <Facts rows={periods.map((key, i) => [m(key), r.windows?.[i] ?? '—'])} />
          <Facts
            rows={[
              [l('currentSpeech'), r.actualSpeech?.join(' / ') ?? '—'],
              [l('ruleChange'), r.next ? 'Gear ' + r.next : '—'],
            ]}
          />
        </>
      ) : (
        <Link className="inline-link" to={link(2, { tab: 'rules' })}>
          {l('rulesTab')}
          <ArrowUpRight size={17} />
        </Link>
      )}
    </>
  )
}

export function RuleAudit({ view }: { view: View }) {
  const { l, s } = view
  const [version, setVersion] = useState<number>()
  const id = String(version ?? s.rules.version)
  const books = ['resident', 'world', 'land']
  return (
    <article>
      <h2>{l('ledgerReview')}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setVersion(Number(new FormData(e.currentTarget).get('version')))
        }}
      >
        <label>
          {l('ruleVersion')}
          <input
            key={s.rules.version}
            name="version"
            required
            min={1}
            max={4294967295}
            type="number"
            defaultValue={id}
          />
        </label>
        <button>{l('find')}</button>
      </form>
      <h3>
        {l('ruleVersion')} · v{id}
      </h3>
      <Evidence
        view={view}
        compare
        checks={books.map((book) => ({
          id: book + ':Settlement.RuleByVersion',
          values: { id },
          title: book[0]!.toUpperCase() + book.slice(1),
        }))}
      />
      <h3>
        {l('active')} · {l('ruleChange')}
      </h3>
      <Evidence
        view={view}
        checks={[
          ...books.map((book) => ({
            id: book + ':Settlement.RuleStatus',
            title: book[0]!.toUpperCase() + book.slice(1),
          })),
          { id: 'message:Conversation.Windows', title: l('currentSpeech') },
        ]}
      />
    </article>
  )
}
