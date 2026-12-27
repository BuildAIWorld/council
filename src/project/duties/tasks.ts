import type { Action, Motion, Change, World, Preview } from '@myaiworld/vara/council'
import { motionKind } from '@myaiworld/vara/council'
import type { Label, Translate } from '../dashboardCopy'
import type { ManagementCopy } from './managementCopy'
import { recordNumber } from '../ui/navigation'

// Every SDK intent has one task group. Membership is never a permission grant.
export const groups = {
  offices: ['appoint', 'resign', 'transferReview', 'cancel', 'finish'],
  decisions: ['technical', 'approve', 'joint', 'execute'],
  rules: ['scheduleLimits', 'proposeLimits', 'scheduleRules'],
  voting: ['lockStake', 'withdrawStake', 'enrollVoter', 'voteStage', 'voteMotion'],
  workshop: [
    'grant',
    'revoke',
    'relay',
    'replaceWorkshop',
    'relayPlan',
    'sealWorkshop',
    'relayWorkshop',
  ],
  vaultTitle: [
    'deposit',
    'spend',
    'transferFinance',
    'scheduleBurn',
    'cancelBurn',
    'confirmBurn',
    'executeBurn',
  ],
  control: ['pay', 'rotate', 'vetoGroup', 'removeVeto', 'reject', 'withdraw'],
  recovery: ['recoverBirth', 'resumePurchase', 'retryPayment', 'deliverStock', 'closeAction'],
} as const satisfies Partial<Record<Label, readonly Action[]>>

type Group = keyof typeof groups
export const groupNames = Object.keys(groups) as Group[]
export function taskName(name: string | null) {
  return groupNames.flatMap((key) => [...groups[key]]).find((item) => item === name)
}
export function groupFor(action: Action) {
  return groupNames.find((key) => (groups[key] as readonly Action[]).includes(action))
}
// Only reuse identifiers within their own registry. A malformed bookmark must never
// silently select the newest record.
export function initialRecord(
  params: URLSearchParams | undefined,
  change: boolean,
  latest?: number,
) {
  const section = params?.get('section')
  if (section && section !== (change ? '1' : '2')) return
  if (params?.has('id')) return recordNumber(params.get('id'))
  return latest || undefined
}

export function requirement(action: Action, l: Translate, m: ManagementCopy) {
  switch (action) {
    case 'appoint':
    case 'resign':
    case 'cancel':
      return l('currentHolder')
    case 'technical':
    case 'transferReview':
      return l('technical')
    case 'joint':
      return l('technical') + ' + G1'
    case 'scheduleLimits':
    case 'scheduleRules':
    case 'scheduleBurn':
    case 'cancelBurn':
      return 'G1'
    case 'spend':
    case 'transferFinance':
    case 'confirmBurn':
      return m('vault')
    case 'reject':
      return l('veto')
    case 'withdraw':
      return l('control')
    case 'finish':
    case 'execute':
    case 'executeBurn':
      return l('ready')
    case 'voteStage':
    case 'voteMotion':
    case 'enrollVoter':
      return m('eligibility')
    default:
      return groupFor(action) === 'recovery' ? m('recoveryNote') : undefined
  }
}

export function motionActions(m: Motion, s: World, viewer?: string): Action[] {
  const kind = motionKind(m.action)
  if (
    !s.governance ||
    s.governance.missing.length > 0 ||
    m.stage !== s.governance.stage ||
    m.executed ||
    m.stale ||
    m.until <= s.gear ||
    kind === 'unknown'
  )
    return []
  if (m.ready) return s.gear >= m.ready ? ['execute'] : []
  const actions: Action[] = []
  if (kind !== 'revoke' && !m.technical) actions.push('technical')
  if (m.stage === 3) {
    actions.push('voteMotion')
  } else if (m.approvals.length < m.stage && (!viewer || !m.approvals.includes(viewer))) {
    actions.push('approve')
    if (m.stage === 1 && kind !== 'revoke' && !m.technical && !m.approvals.length)
      actions.push('joint')
  }
  return actions
}
export function changeActions(c: Change, s: World, viewer?: string): Action[] {
  if (
    c.result ||
    c.until <= s.gear ||
    !s.governance ||
    s.governance.missing.length > 0 ||
    !s.governance.offices.some(
      (o) => o.role === c.role && o.pending === c.id && o.epoch === c.epoch && o.holder === c.from,
    )
  )
    return []
  const tasks: Action[] = []
  if (s.gear >= Math.max(c.ready, s.governance.delivery)) tasks.push('finish')
  if (!viewer || viewer === c.from) tasks.push('cancel')
  return tasks
}
export function timing(preview: Preview, native: string) {
  if (preview.effectiveAfter)
    return (preview.intent?.execute ? native : 'Gear') + ' ' + preview.effectiveAfter
  if (preview.intent?.execute === false && preview.details?.group?.delay !== undefined)
    return preview.details.group.delay + ' ' + native
  return '—'
}

// Invalidate the displayed preview as soon as its underlying evidence changes.
// The SDK repeats all checks against a fresh block before submitting.
export function previewContext(s: World, address: string, action?: Action) {
  const g = s.governance
  return JSON.stringify([
    address,
    action,
    g?.stage,
    g?.offices,
    g?.missing,
    g?.latest,
    g?.latestChange,
    g?.delivery,
    g?.revoked,
    g?.approved,
    g?.motions,
    g?.changes,
    s.rules.version,
    s.rules.next,
    s.rules.digest,
    s.limits?.current.version,
    s.limits?.next,
    s.finance?.groups,
    s.finance?.policy,
    s.finance?.announcements,
    s.finance?.approvals,
    s.vault?.finance,
    s.capabilities,
    action === 'voteStage' ? g?.voting?.round : undefined,
    g?.voting?.nominee,
    g?.activated,
    g?.stopped,
    action === 'spend' || action === 'scheduleBurn' ? s.vault?.available : undefined,
  ])
}
