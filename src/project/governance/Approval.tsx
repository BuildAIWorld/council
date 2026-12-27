import { Evidence } from '../ui/Evidence'
import { motionKind } from '@myaiworld/vara/council'
import type { Motion } from '@myaiworld/vara/council'
import { MotionLimits } from './Limits'
import type { View } from '@/project/session/view'
import { AccountId, Facts, motionName, PublicId } from '@/project/ui/Facts'
export function Approval({ view, m }: { view: View; m: Motion }) {
  const { l } = view
  const g = view.s.governance!
  const kind = motionKind(m.action)
  const previous =
    g.activated === m.opened || g.stopped === m.opened
      ? 'unverified'
      : g.activated && g.activated < m.opened && (!g.stopped || g.stopped > m.opened)
        ? 'active'
        : 'none'
  const account = (value: string) => <AccountId key={value} value={value} l={l} />
  const id = (value: string) => <PublicId value={value} l={l} />
  const gear = (height: number) => (height ? 'Gear ' + height : '—')
  const authority = m.stage === 3 ? l('votes') : m.stage === 2 ? l('committee') : l('approve')
  // ABI 31 quorum shown for review only. The SDK and program check each action.
  const threshold = 'G' + m.stage + ' · ' + authority + ' × ' + (m.stage === 1 ? 1 : 2)
  return (
    <>
      <Facts
        rows={[
          [l('changes'), motionName(l, m.action)],
          [l('originalState'), m.limits ? 'v' + m.limits.parent : l(previous)],
          [
            l('requestedState'),
            kind === 'grant'
              ? l('grantTerms')
              : kind === 'revoke'
                ? l('stopFuture')
                : motionName(l, m.action),
          ],
          [l('threshold'), kind === 'revoke' ? threshold : l('technical') + ' + ' + threshold],
          [l('target'), m.limits ? 'World' : id(m.shop)],
          ['Manifest', id(m.manifest)],
          ['Digest', id(m.digest)],
          [
            l('technical') + ' / ' + m.techEpoch,
            kind === 'revoke' ? '—' : m.technical ? account(m.technical) : l('pending'),
          ],
          [
            authority + (m.stage === 1 ? ' G1 / ' + m.g1Epoch : ''),
            m.stage === 3 ? m.votes : m.approvals.length ? m.approvals.map(account) : l('pending'),
          ],
          [l('interval'), gear(m.opened) + ' – ' + gear(m.until)],
          [l('earliest'), gear(m.ready)],
          [l('dispatch'), gear(m.executed)],
        ]}
      />
      <Evidence
        view={view}
        checks={[
          {
            id: 'governance:Governance.Motion',
            values: { digest: m.digest },
            title: l('motionBallots'),
          },
        ]}
      />
      {m.limits && <MotionLimits view={view} motion={m} />}
      <details>
        <summary>{l('original')}</summary>
        {!m.limits && <p>Code · {m.code}</p>}
        <code>{m.body}</code>
      </details>
    </>
  )
}
