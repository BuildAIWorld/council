import { ledgerRole } from '@myaiworld/vara/council'
import type { Action, CouncilPin, Five, Intent } from '@myaiworld/vara/council'
import { fees, periods } from '../governance/parameters'

export const digestActions = [
  'scheduleRules',
  'scheduleBurn',
  'cancelBurn',
  'confirmBurn',
  'executeBurn',
  'relayPlan',
  'relayWorkshop',
  'sealWorkshop',
]
export function formIntent(action: Action, form: FormData, pin?: CouncilPin): Intent {
  const intent: Intent = { action }
  const text = (name: string) => String(form.get(name) ?? '').trim()
  function integer(name: string) {
    const raw = text(name)
    if (!/^(0|[1-9]\d*)$/.test(raw) || !Number.isSafeInteger(Number(raw))) throw Error('INTEGER')
    return Number(raw)
  }
  if (action === 'appoint' || action === 'resign') intent.role = integer('role')
  if (action === 'rotate' || action === 'vetoGroup') {
    const roster = pin && 'groups' in pin ? pin.groups?.[integer('members')] : undefined
    if (!roster) throw Error('ROSTER')
    intent.members = roster
  }
  if (['pay', 'rotate', 'vetoGroup', 'removeVeto'].includes(action)) {
    const phase = text('phase')
    if (phase !== 'announce' && phase !== 'execute') throw Error('PHASE')
    intent.execute = phase === 'execute'
  }
  if (action === 'withdraw' || action === 'reject') intent.hash = text('hash')
  if (action === 'deliverStock') {
    const coordinate = (name: string) => {
      if (!/^-?\d{1,6}$/.test(text(name))) throw Error('COORDINATE')
      return Number(text(name))
    }
    intent.point = { x: coordinate('x'), z: coordinate('z') }
  }
  if (form.has('payer')) {
    intent.payer = text('payer')
    intent.nonce = text('nonce')
  }
  if (form.has('ledger')) {
    intent.ledger = ledgerRole(text('ledger'))
    if (!intent.ledger) throw Error('LEDGER')
  }
  if (action === 'retryPayment') intent.index = integer('index')
  if (digestActions.includes(action)) intent.hash = text('hash')
  if (form.has('target')) intent.target = text('target')
  if (form.has('value')) intent.value = text('value')
  if (form.has('id')) intent.id = integer('id')
  if (form.has('token')) {
    intent.token = text('token')
    intent.version = text('version')
  }
  if (action === 'scheduleBurn') intent.delay = integer('delay')
  if (action === 'scheduleLimits' || action === 'proposeLimits') {
    const values = {
      survey: integer('survey'),
      entries: integer('entries'),
      players: integer('players'),
      buy: integer('buy'),
      steps: integer('steps'),
    }
    if (values.survey > values.entries || Object.values(values).some((v) => !v))
      throw Error('WORLD_LIMITS')
    intent.limits = { parent: integer('parent'), start: integer('start'), values }
  }
  if (action === 'scheduleRules')
    intent.rules = {
      parent: integer('parent'),
      start: integer('start'),
      prices: fees.map((name) => text(name)) as Five<string>,
      burns: fees.map((name) => integer(name + 'Burn')) as Five<number>,
      windows: periods.map(integer) as NonNullable<Intent['rules']>['windows'],
    }
  return intent
}
