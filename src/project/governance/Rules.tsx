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

export function RuleAudit({ view, target }: { view: View; target: number }) {
  const { l } = view
  const id = String(target)
  const books = ['world', 'land', 'resident']
  return (
    <>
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
    </>
  )
}
