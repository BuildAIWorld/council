import { Link } from 'react-router-dom'
import { officeName } from '@myaiworld/vara/council'
import { Landmark, ShieldCheck } from 'lucide-react'
import { Facts, AccountId } from '../ui/Facts'
import { Control } from '../ui/Control'
import type { View } from '../session/view'
import { Actions } from '../duties/Actions'
import { Records } from '../governance/Records'

export function Offices({ view }: { view: View }) {
  const { s, pin, l, link } = view
  const g = s.governance
  const charter = pin.root.charter
  if (!charter)
    return (
      <article>
        <Control view={view} />
      </article>
    )
  if (!g) return <p role="alert">{l('error')}</p>
  const roster = charter.committee.filter((a) => !/^0x0+$/.test(a))
  const nominee = g.voting?.nominee
  const technical = g.offices.find((o) => officeName(o.role) === 'technical')
  const nomination =
    nominee &&
    g.changes.find(
      (row) => row.id === technical?.pending && row.to === nominee[0] && row.until === nominee[1],
    )
  return (
    <>
      <div className="columns office-grid">
        {g.offices.map((row) => {
          const name = officeName(row.role)
          const tech = name === 'technical'
          return (
            <article key={row.role}>
              <h2>
                {tech ? <ShieldCheck /> : <Landmark />}
                {tech ? l('technical') : name === 'leader' ? 'G1' : '—'}
                <small>
                  {l('generation')} {row.epoch}
                </small>
              </h2>
              <AccountId value={row.holder} l={l} />
              {row.pending ? (
                <Link className="record" to={link(1, { id: row.pending })}>
                  {l('history')} #{row.pending}
                </Link>
              ) : (
                name !== 'unknown' &&
                (!view.permissions ||
                  view.permissions.offices.some((o) => o.role === row.role)) && (
                  <Actions
                    view={view}
                    fields={{ role: row.role }}
                    items={tech ? ['appoint', 'resign', 'transferReview'] : ['appoint', 'resign']}
                  />
                )
              )}
            </article>
          )
        })}
      </div>
      {g.offices.length > 1 && g.offices[0]?.holder === g.offices[1]?.holder && (
        <p className="readonly-note">{l('combined')}</p>
      )}
      <Records view={view} kind="change" />
      <div className="columns">
        <article>
          <h2>{l('committee')}</h2>
          <Facts
            rows={[
              [l('founder'), <AccountId key="founder" value={charter.founder} l={l} />],
              [
                l('committee'),
                roster.length
                  ? roster.map((value) => <AccountId key={value} value={value} l={l} />)
                  : l('vacant'),
              ],
              [
                l('nominee'),
                nominee ? (
                  <>
                    {nomination ? (
                      <Link to={link(1, { id: nomination.id })}>
                        {l('history')} #{nomination.id}
                      </Link>
                    ) : (
                      l('unverified')
                    )}
                    <AccountId key={nominee[0]} value={nominee[0]} l={l} /> Gear &lt; {nominee[1]}
                  </>
                ) : g.voting ? (
                  l('empty')
                ) : (
                  l('unverified')
                ),
              ],
            ]}
          />
          <Link to={link(2, { tab: 'votes' })}>{l('ballotTab')} →</Link>
        </article>
        <article>
          <h2>{l('proxy')}</h2>
          <Control view={view} />
          <Link to={link(3, { tab: 'proxy' })}>{l('noticeList')} →</Link>
        </article>
      </div>
    </>
  )
}
