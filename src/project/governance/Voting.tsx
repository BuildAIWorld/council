import { Actions } from '../duties/Actions'
import { VoterLookup } from './VoterLookup'
import { votingTerms } from '@myaiworld/vara/council'
import type { View } from '@/project/session/view'
import { AccountId } from '@/project/ui/Facts'
export function Voting({ view }: { view: View }) {
  const { s, l, pin } = view
  const g = s.governance
  const ballot = g?.voting
  if (!g || !ballot) return <p role="alert">{l('unverified')}</p>
  const terms = votingTerms(s, pin)!
  return (
    <div className="columns">
      <article>
        <h2>
          {l('voting')} · G{g.stage}
        </h2>
        <div className="ballot-stats">
          <div>
            {l('votingRound')}
            <strong>#{ballot.round}</strong>
            <small>
              Gear {terms.start} – {terms.end}
            </small>
          </div>
          <div>
            {l('stageBallots')}
            <strong>{terms.threshold ? `${ballot.votes.length} / ${terms.threshold}` : '—'}</strong>
            <small>
              {l('voteNotice')} · {ballot.notice}
            </small>
          </div>
          <div>
            {l('bond')}
            <strong>{ballot.bond} TVARA</strong>
            <small>
              {l('hold')} · {ballot.hold}
            </small>
          </div>
        </div>
        {ballot.votes.map((vote) => (
          <div className="record" key={vote.token}>
            <strong>
              #{vote.token} · v{vote.version}
            </strong>
            <AccountId value={vote.wallet} l={l} />
            <span>Gear {vote.at}</span>
          </div>
        ))}
        {g.stage < 3 && !terms.threshold && <p className="readonly-note">{l('vacantSeats')}</p>}
        <Actions
          view={view}
          items={[
            'lockStake',
            'withdrawStake',
            'enrollVoter',
            ...(terms.threshold && g.stage < 3 && s.gear >= g.delivery
              ? ['voteStage' as const]
              : []),
          ]}
        />
      </article>
      <VoterLookup view={view} />
    </div>
  )
}
