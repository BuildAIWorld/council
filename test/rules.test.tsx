import { MemoryRouter } from 'react-router-dom'
import { renderToStaticMarkup } from 'react-dom/server'
import { RuleWorkspace } from '../src/project/governance/RuleWorkspace'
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
    params: new URLSearchParams(),
    l: translator('en'),
    m: managementCopy(messages.en),
    writable: true,
    permissions: { actions: ['scheduleLimits', 'scheduleRules'] },
    s: {
      gear: 140,
      limitNotice: 12,
      governance: { stage: 1, missing: [], voting: { notice: 6 } },
      capabilities: { management: true, scheduleRules: true },
      limits: { current: { version: 1, values: hard },round:{version:1, values:hard}, hard, next: null,playersUsed:0,remaining:64 },
      rules: {
        version: 1,
        explore: '0',
        buy: '1',
        birth: '1',
        transfer: '1',
        travel: '0.01',
        burns: [0, 1, 5, 5000, 10000],
        windows: [4, 5, 6, 7, 8],
        next: null,
      },
    },
  } as unknown as View
}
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
test('authority and schedule gates stay independent and fail closed on missing prices', () => {
  const v = fixture()
  assert.equal(earliestLimit(v, 'scheduleLimits'), 153)
  assert.equal(earliestLimit(v, 'proposeLimits'), 159)
  assert.equal(blockedReason(v, 'scheduleRules'), '')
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
  assert.equal(resultLabel(v, track), 'limitScheduled')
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
      <MemoryRouter>
        <RuleWorkspace view={view} />
      </MemoryRouter>,
    )
  const pending = read()
  assert.match(pending, /Blocks left 60/)
  assert.match(pending, /Blocks left 75/)
  assert.equal(pending.match(/View progress/g)?.length, 3)
  assert.doesNotMatch(pending, /action=schedule/)
  view.s.limits!.next = null
  const limit = read()
  assert.match(limit, /action=scheduleLimits/)
  assert.doesNotMatch(limit, /action=scheduleRules/)
  view.s.rules.next = null
  assert.match(read(), /action=scheduleRules/)
})
