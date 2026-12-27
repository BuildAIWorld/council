import { ArrowUpRight, BookOpen, Factory, ScrollText, Vote } from 'lucide-react'
import { Link } from 'react-router-dom'
import { temple } from '@myaiworld/assets/branding'
import { votingTerms } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { Sections } from '../ui/Sections'
import { Records } from './Records'
import { LimitPanel } from './Limits'
import { fields } from './parameters'
import { Rules, RuleAudit } from './Rules'
import { Voting } from './Voting'
import { Workshop } from './Workshop'
import { Actions } from '../duties/Actions'

const tabs = [
  ['motions', 'decisions', ScrollText],
  ['rules', 'rulesTab', BookOpen],
  ['votes', 'ballotTab', Vote],
  ['workshop', 'workshop', Factory],
] as const

function Summary({ view }: { view: View }) {
  const { s, pin, l } = view
  const g = s.governance!
  const terms = votingTerms(s, pin)
  const open = g.motions.filter((m) => !m.executed && !m.stale && s.gear < m.until)
  return (
    <div className="stage-summary">
      <div className="stage-lead">
        <img alt="" src={temple} />
        <div>
          <small>{l('stage')}</small>
          <strong>G{g.stage}</strong>
        </div>
      </div>
      <div>
        <small>{l('openItems')}</small>
        <strong>{g.missing.length ? '—' : open.length}</strong>
        {g.latest > g.motions.length && <small>{l('recentOnly')}</small>}
      </div>
      <div>
        <small>{l('votingRound')}</small>
        <strong>{g.voting ? '#' + g.voting.round : '—'}</strong>
        {terms && (
          <small>
            Gear {terms.start} – {terms.end}
          </small>
        )}
      </div>
      <div>
        <small>{l('voteNotice')}</small>
        <strong>
          {g.voting?.notice ?? '—'} <small>Gear</small>
        </strong>
      </div>
    </div>
  )
}

function CurrentLimits({ view }: { view: View }) {
  const { l, link, s } = view
  const limits = s.limits
  return (
    <article className="limit-summary">
      <h2>
        {l('limits')} {limits && <small>v{limits.current.version}</small>}
      </h2>
      {limits ? (
        <dl>
          {fields.map(([key, label]) => (
            <div key={key}>
              <dt>{l(label)}</dt>
              <dd>{limits.current.values[key]}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>{l('unverified')}</p>
      )}
      <Link className="inline-link" to={link(2, { tab: 'rules' })}>
        {l('rulesTab')}
        <ArrowUpRight size={17} />
      </Link>
    </article>
  )
}

export function GovernanceView({ view }: { view: View }) {
  const { params, s, pin, l } = view
  const g = s.governance
  const tab = tabs.find(([id]) => id === params.get('tab'))?.[0] ?? 'motions'
  if (!pin.root.charter)
    return (
      <>
        <LimitPanel view={view} />
        <article>
          <Rules view={view} />
        </article>
      </>
    )
  if (!g) return <p role="alert">{l('unverified')}</p>
  return (
    <>
      <Summary view={view} />
      <Sections view={view} items={tabs} current={tab} section={2} />
      {tab === 'motions' && (
        <div className="decisions-layout">
          <Records view={view} kind="motion" />
          {!params.has('id') && !g.latest && <CurrentLimits view={view} />}
        </div>
      )}
      {tab === 'rules' && (
        <>
          <LimitPanel view={view} />
          <div className="columns">
            <article>
              <Rules view={view} expanded />
              {s.capabilities?.scheduleRules && !s.rules.next && g.stage === 1 && (
                <Actions view={view} items={['scheduleRules']} />
              )}
            </article>
            <RuleAudit view={view} />
          </div>
        </>
      )}
      {tab === 'votes' && <Voting view={view} />}
      {tab === 'workshop' && <Workshop view={view} />}
    </>
  )
}
