import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { RuleComparison, RuleVersion } from '@myaiworld/vara/council'
import { feeChange, initialGroup, limitChange } from '../src/project/governance/ruleChanges'
import { MemoryRouter } from 'react-router-dom'
import { renderToStaticMarkup } from 'react-dom/server'
import { RuleWorkspace } from '../src/project/governance/RuleWorkspace'
import { RuleForm } from '../src/project/duties/RuleForm'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { View } from '../src/project/session/view'
import {
  basisPoints,
  decimal,
  percent,
  validField,
  blockedReason,
  earliestLimit,
  parameters,
} from '../src/project/governance/ruleFields'
import { resultLabel, type Tracking } from '../src/project/governance/RuleStatus'
import { messages } from '../src/shared/i18n'
import { translator } from '../src/project/dashboardCopy'
import { managementCopy } from '../src/project/duties/managementCopy'
const hard = { survey: 20, entries: 64, players: 8, buy: 1024, steps: 4096 }
const row = {
  version: 2,
  values: { ...hard, survey: 1 },
  decision: 'message',
  start: 200,
  scheduled: 80,
}
function fixture() {
  return {
    pin: { root: { origin: 'world' } },
    client: {},
    params: new URLSearchParams(),
    l: translator('en'),
    m: managementCopy(messages.en),
    writable: true,
    permissions: { actions: ['scheduleLimits', 'scheduleRules'] },
    s: {
      gear: 140,
      deadline: 0,
      limitNotice: 12,
      governance: { stage: 1, missing: [], voting: { notice: 6 } },
      capabilities: { management: true, scheduleRules: true },
      limits: {
        current: { version: 1, values: hard },
        round: { version: 1, values: hard },
        hard,
        next: null,
        playersUsed: 0,
        remaining: 64,
      },
      rules: {
        version: 1,
        notice: 12,
        explore: '0',
        buy: '1',
        birth: '1',
        transfer: '1',
        travel: '0.01',
        burns: [0, 1, 5, 5000, 10000],
        windows: [4, 5, 6, 7, 8, 4, 8],
        next: null,
      },
    },
  } as unknown as View
}
function renderFees(view: View) {
  return renderToStaticMarkup(
    <RuleForm
      action="scheduleRules"
      view={view}
      first="explore"
      busy={false}
      voter={false}
      dirty={() => {}}
      prepare={() => {}}
    />,
  )
}

test('survey observation needs two blocks and grace needs one', () => {
  const fields = parameters(fixture(), 'scheduleRules')
  const observation = fields.find(f => f.name === 'observation')!
  const grace = fields.find(f => f.name === 'grace')!
  assert.equal(validField(observation, '1'), false)
  assert.equal(validField(observation, '2'), true)
  assert.equal(validField(grace, '0'), false)
  assert.equal(validField(grace, '1'), true)
})

test('fee editing uses the SDK height in five languages and keeps the ID read-only', () => {
  for (const locale of ['en', 'zh-Hans', 'zh-Hant', 'ko', 'ja'] as const) {
    const v = fixture()
    v.l = translator(locale)
    v.m = managementCopy(messages[locale])
    v.s.deadline = 170
    const html = renderFees(v)
    assert.ok(html.includes(v.l('autoSchedule')))
    assert.ok(html.includes(v.l('customHeight')))
    assert.match(html, /Gear 290/)
    assert.match(html, /<details>.*<code>0x[0-9a-f]{64}<\/code><\/details>/)
    assert.doesNotMatch(html, /name="(hash|start)"/)
  }
})
test('fee editing requires a custom height for a short window and blocks impossible dates', () => {
  const v = fixture()
  v.s.deadline = 0xffffffff - 7
  const short = renderFees(v)
  assert.ok(short.includes(v.l('shortMargin')))
  assert.match(short, /name="start"/)
  v.s.deadline = 0xffffffff
  const blocked = renderFees(v)
  assert.ok(blocked.includes(v.l('noRuleWindow')))
  assert.doesNotMatch(blocked, /name="(hash|start)"/)
})
test('rule input keeps zero fees, integer bps and exact travel precision', () => {
  for (let b = 0; b <= 10000; b++) assert.equal(basisPoints(percent(b)), b)
  for (const value of ['1e2', '-1', '0.101', '100.01', ''])
    assert.equal(basisPoints(value), undefined)
  const [fee, , , , travel] = parameters(fixture(), 'scheduleRules')
  for (const n of ['0', '0.000000000001', '1000000.00']) assert.ok(validField(fee!, n))
  for (const n of ['1000000.000000000001', '0.0000000000001', '1e2', '-1'])
    assert.ok(!validField(fee!, n))
  assert.ok(!validField(travel!, '0.000000000001'))
  assert.ok(validField(travel!, '0.000000000010'))
  assert.equal(decimal('0.01000'), '0.01')
})
test('public readers and accounts without rule authority cannot edit either family', () => {
  const v = fixture()
  const roles = v.permissions!
  v.permissions = undefined
  assert.ok(blockedReason(v, 'scheduleRules'))
  assert.ok(blockedReason(v, 'scheduleLimits'))
  v.permissions = { ...roles, actions: ['deposit'] }
  assert.ok(blockedReason(v, 'scheduleRules'))
  assert.ok(blockedReason(v, 'scheduleLimits'))
  v.s.rules.next = 200
  assert.equal(blockedReason(v, 'scheduleRules'), v.l('untilActive'))
})

test('authority and schedule gates stay independent and fail closed on missing prices', () => {
  const v = fixture()
  assert.equal(earliestLimit(v, 'scheduleLimits'), 153)
  assert.equal(earliestLimit(v, 'proposeLimits'), 159)
  assert.equal(blockedReason(v, 'scheduleRules'), '')
  delete v.s.rules.notice
  assert.ok(blockedReason(v, 'scheduleRules'))
  v.s.rules.notice = 12
  v.s.limits!.next = row
  assert.ok(blockedReason(v, 'scheduleLimits'))
  assert.equal(blockedReason(v, 'scheduleRules'), '')
  v.s.rules.next = 210
  assert.ok(blockedReason(v, 'scheduleRules'))
  v.s.limits!.next = null
  assert.equal(blockedReason(v, 'scheduleLimits'), '')
  v.s.rules.next = null
  v.s.rules.buy = ''
  assert.ok(blockedReason(v, 'scheduleRules'))
  v.s.rules.buy = '0'
  v.s.governance!.stage = 2
  assert.ok(blockedReason(v, 'scheduleRules'))
  v.writable = false
  v.params.set('at', 'fixed')
  assert.equal(blockedReason(v, 'scheduleLimits'), v.l('archived'))
})
test('limit receipts need the matching decision, schedule and active World record', () => {
  const v = fixture()
  const track = {
    preview: {
      action: 'scheduleLimits',
      intent: { limits: { parent: 1, start: 200, values: row.values } },
    },
    receipt: { message: row.decision, state: 'confirmed' },
  } as Tracking
  assert.equal(resultLabel(v, track), 'unsure')
  v.s.limits!.next = row
  assert.equal(resultLabel(v, track), 'limitScheduled')
  v.s.gear = 201
  assert.equal(resultLabel(v, track), 'checkActive')
  v.s.limits!.next = null
  v.s.limits!.current = row
  assert.equal(resultLabel(v, track), 'active')
  for (const patch of [{ decision: 'other' }, { start: 202 }, { values: hard }]) {
    v.s.limits!.current = { ...row, ...patch }
    assert.equal(resultLabel(v, track), 'unsure')
  }
})
test('an accepted rule message and a matching version alone do not confirm the transaction', () => {
  const v = fixture()
  const r = v.s.rules
  r.digest = 'digest'
  const track = {
    preview: {
      action: 'scheduleRules',
      intent: {
        rules: {
          parent: 0,
          start: 120,
          prices: ['0', '1', '1', '1', '0.01'],
          burns: r.burns,
          windows: r.windows,
        },
      },
    },
    receipt: { program: 'accepted', state: 'pending' },
  } as Tracking
  assert.equal(resultLabel(v, track), 'ruleUnverified')
  track.receipt!.state = 'confirmed'
  assert.equal(resultLabel(v, track), 'active')
  r.transfer = '2'
  assert.equal(resultLabel(v, track), 'ruleUnverified')
})

test('both schedules keep progress visible, then independently return the permitted edit path', () => {
  const view = fixture()
  view.s.limits!.next = row
  view.s.rules.next = 215
  const read = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <RuleWorkspace view={view} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  const pending = read()
  assert.match(pending, /Blocks left 60/)
  assert.match(pending, /Blocks left 75/)
  assert.doesNotMatch(pending, /View progress/)
  assert.match(pending, /value="50"/)
  assert.match(pending, /Unchanged · 4/)
  assert.match(pending, /data-changed="true"/)
  assert.equal(initialGroup(view), 'limits')
  assert.equal(initialGroup(view, { version: 2, state: 'conflict' }), 'rules')
  assert.doesNotMatch(pending, /action=schedule/)
  view.s.limits!.next = null
  assert.equal(initialGroup(view), 'rules')
  view.params.set('group', 'limits')
  const limit = read()
  assert.match(limit, /action=scheduleLimits/)
  assert.doesNotMatch(limit, /action=scheduleRules/)
  view.s.rules.next = null
  view.params.set('group', 'rules')
  assert.match(read(), /action=scheduleRules/)
})

test('current, historical and unavailable limits never borrow a different baseline', () => {
  const view = fixture()
  const first = view.s.limits!.current
  assert.equal(limitChange(view, 2, row, first).count, 1)
  assert.equal(limitChange(view, 2, row, null).count, undefined)
  assert.equal(limitChange(view, 2, first).state, 'missing')
  view.s.gear = 200
  assert.equal(limitChange(view, 2, row, first).state, 'checking')
  view.s.limits!.current = row
  assert.equal(limitChange(view, 2, row, first).state, 'active')
  assert.equal(limitChange(view, 1, first).state, 'historical')
})

test('fee tracking matches a public target only with the right snapshot, identity and terms', () => {
  const v = fixture()
  v.s.hash = 'block'
  v.s.rules.digest = 'active'
  v.s.rules.next = 215
  const target: RuleVersion = {
    prices: ['0', '1', '1', '1', '0.01'],
    burns: v.s.rules.burns!,
    windows: v.s.rules.windows!,
    version: 2,
    proposal: 'new',
    digest: 'target',
    start: 215,
  }
  const previous = { ...target, version: 1, digest: 'active', start: 0 }
  const comparison: RuleComparison = {
    state: 'waiting',
    version: 2,
    at: 'block',
    gear: 140,
    previous,
    target,
    changes: [],
    actualSpeech: null,
    ledgers: (['world', 'land', 'resident'] as const).map((name) => ({
      name,
      current: previous,
      previous,
      next: 215,
      target,
    })),
  }
  const track: Tracking = {
    tx: 'transaction',
    preview: {
      signer: 'signer',
      target: 'program',
      call: 'call',
      digest: 'digest',
      params: 'args',
      authorization: 'G1',
      fee: '0',
      gas: '1',
      validBefore: 160,
      at: 'block',
      effectiveAfter: 215,
      action: 'scheduleRules',
      intent: { action: 'scheduleRules', hash: 'new', rules: { ...target, parent: 1 } },
    },
    receipt: { tx: 'transaction', block: 'block', program: 'accepted', state: 'pending' },
  }
  const label = (patch: Partial<RuleComparison>) =>
    resultLabel(v, track, feeChange(v, 2, { ...comparison, ...patch }))
  assert.equal(label({}), 'waitingLimits')
  for (const patch of [
    { gear: 141 },
    { at: 'other' },
    { version: 1 },
    { target: null },
    { target: { ...target, proposal: 'other' } },
    { target: { ...target, start: 220 } },
    { state: 'conflict' },
    { state: 'missing' },
  ] as const)
    assert.equal(label(patch), 'ruleUnverified')
  track.receipt!.state = 'partial'
  assert.equal(label({}), 'partial')
  track.preview.action = 'proposeLimits'
  track.receipt!.state = 'confirmed'
  track.receipt!.id = 5
  assert.equal(label({}), 'motions')
})
