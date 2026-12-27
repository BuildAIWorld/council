import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { View } from '../session/view'
import { Evidence } from '../ui/Evidence'
import { fees } from './parameters'

export function Rules({ view: { s, l, link } }: { view: View }) {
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
          </tr>
        </thead>
        <tbody>
          {fees.map((key) => (
            <tr key={key}>
              <th scope="row">{l(key === 'travel' ? 'travelBase' : key)}</th>
              <td>{r[key] || l('unquoted')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Link className="inline-link" to={link(2, { tab: 'rules' })}>
        {l('rulesTab')}
        <ArrowUpRight size={17} />
      </Link>
    </>
  )
}

export function RuleAudit({ view, target }: { view: View; target?: number }) {
  const { l, s } = view
  const [version, setVersion] = useState<number>()
  const id = String(version ?? target ?? s.rules.version + (s.rules.next ? 1 : 0))
  const books = ['resident', 'world', 'land']
  return (
    <article>
      <h2>{l('ledgerReview')}</h2>
      <form
        className="query-row"
        onSubmit={(e) => {
          e.preventDefault()
          setVersion(Number(new FormData(e.currentTarget).get('version')))
        }}
      >
        <label>
          {l('ruleVersion')}
          <input
            key={id}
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
