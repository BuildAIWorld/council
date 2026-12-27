import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Action, Change, Motion, Preview, World } from '@myaiworld/vara/council'
import { messages, type Locale } from '../src/shared/i18n'
import { translator } from '../src/project/dashboardCopy'
import { managed, managementCopy } from '../src/project/duties/managementCopy'
import { formIntent } from '../src/project/duties/intent'
import { ManagementFields } from '../src/project/duties/ManagementFields'
import {
  changeActions,
  groupNames,
  groups,
  initialRecord,
  motionActions,
  taskName,
  timing,
} from '../src/project/duties/tasks'
import type { View } from '../src/project/session/view'
import { inspect, matchLedgers } from '../src/project/ui/Evidence'
import { recordState } from '../src/project/ui/Facts'
import { position } from '../src/project/ui/navigation'

test('every published intent has exactly one task group and localized label', () => {
  type Listed = (typeof groups)[keyof typeof groups][number]
  const complete: Exclude<Action, Listed> extends never ? true : false = true
  assert.ok(complete)
  const tasks = groupNames.flatMap((key) => [...groups[key]])
  assert.equal(tasks.length, 42)
  assert.equal(new Set(tasks).size, tasks.length)
  assert.equal(taskName('unknown'), undefined)
  for (const locale of Object.keys(messages) as Locale[]) {
    const l = translator(locale)
    const m = managementCopy(messages[locale])
    for (const task of tasks) {
      assert.equal(taskName(task), task)
      assert.ok((managed(task) ? m(task) : l(task)).trim())
    }
  }
})

test('motion actions track G2 review, G3 ballots, notice, dispatch and stale records', () => {
  const s = { gear: 10, governance: { stage: 2, missing: [] } } as unknown as World
  const m = { id: 4, action: 4, stage: 2, until: 20, approvals: [] } as unknown as Motion
  assert.deepEqual(motionActions(m, s), ['technical', 'approve'])
  s.governance!.stage = 3
  assert.deepEqual(motionActions(m, s), [])
  m.stage = 3
  assert.deepEqual(motionActions(m, s), ['technical', 'voteMotion'])
  m.action = 2
  assert.deepEqual(motionActions(m, s), ['voteMotion'])
  m.ready = 12
  assert.deepEqual(motionActions(m, s), [])
  s.gear = 12
  assert.deepEqual(motionActions(m, s), ['execute'])
  for (const update of [{ stale: true }, { executed: 12 }, { until: 12 }, { action: 99 }])
    assert.deepEqual(motionActions({ ...m, ...update }, s), [])
  s.governance!.missing = [2]
  assert.deepEqual(motionActions(m, s), [])
})

test('handover requires the matching office and epoch, delivery period and a live record', () => {
  const row: Change = {
    id: 5,
    role: 1,
    epoch: 3,
    from: 'a',
    to: 'b',
    resign: false,
    ready: 7,
    until: 20,
    result: 0,
    at: 0,
  }
  const s = {
    gear: 10,
    governance: {
      delivery: 12,
      missing: [],
      offices: [{ role: 1, epoch: 3, pending: 5, holder: 'a' }],
    },
  } as unknown as World
  assert.equal(recordState(row, 10, 12), 'notice')
  assert.deepEqual(changeActions(row, s), ['cancel'])
  s.gear = 12
  assert.deepEqual(changeActions(row, s), ['finish', 'cancel'])
  assert.deepEqual(changeActions(row, s, 'b'), ['finish'])
  assert.deepEqual(changeActions({ ...row, from: 'x' }, s), [])
  for (const update of [{ role: 2 }, { epoch: 4 }, { result: 2 }, { until: 12 }])
    assert.deepEqual(changeActions({ ...row, ...update }, s), [])
  assert.equal(recordState({ ...row, result: 2 }, 30), 'canceled')
})

test('an older motion and burn digest stay selected, unrelated records and payment inputs do not', () => {
  const burn = '0x' + 'de'.repeat(32)
  const params = new URLSearchParams(
    'section=2&duties=1&action=voteMotion&id=7&world=old&at=fixed&status=pending&target=untrusted&value=456&burn=' +
      burn,
  )
  const view = {
    params,
    l: translator('en'),
    s: { rules: {}, governance: { latest: 14 } },
  } as unknown as View
  const render = (action: Action) =>
    renderToStaticMarkup(
      <ManagementFields
        view={view}
        m={managementCopy(messages.en)}
        action={action}
        busy={false}
        residentProposal={false}
      />,
    )
  assert.match(render('voteMotion'), /name="id"[^>]*value="7"/)
  assert.equal(initialRecord(params, true, 15), undefined)
  assert.equal(initialRecord(new URLSearchParams('id=1e3'), false, 14), undefined)
  assert.doesNotMatch(render('spend'), /untrusted|456/)
  for (const action of ['confirmBurn', 'cancelBurn', 'executeBurn'] as const)
    assert.ok(render(action).includes(burn))
  assert.ok(!render('scheduleBurn').includes(burn))
  const back = new URLSearchParams(position(view, { id: null }).split('?')[1])
  assert.equal(back.get('status'), 'pending')
  assert.equal(back.get('at'), 'fixed')
  for (const key of ['duties', 'action', 'id']) assert.ok(!back.has(key))
})

test('proxy delays come from SDK evidence and native heights stay distinct from Gear', () => {
  const preview = { intent: { execute: false }, details: { group: { delay: 73 } } } as Preview
  assert.equal(timing(preview, 'native'), '73 native')
  assert.equal(timing({ ...preview, details: undefined }, 'native'), '—')
  assert.equal(
    timing({ ...preview, intent: { action: 'pay', execute: true }, effectiveAfter: 98 }, 'native'),
    'native 98',
  )
  assert.equal(
    timing({ ...preview, intent: { action: 'execute' }, effectiveAfter: 55 }, 'native'),
    'Gear 55',
  )
})

test('same-block proof accepts zero, distinguishes missing or partial propagation and refuses writes', async () => {
  const row = [1, 0, '0']
  assert.equal(matchLedgers([row, row, row]), true)
  for (const value of [null, [], [1, 1, '0']]) assert.equal(matchLedgers([row, value, row]), false)
  assert.equal(matchLedgers([row, row]), false)
  const calls: unknown[][] = []
  const view = {
    s: { hash: 'pinned' },
    client: {
      catalog: [
        { id: 'ledger', kind: 'read', address: 'a' },
        { id: 'command', kind: 'write', address: 'a' },
        { id: 'missing', kind: 'read' },
      ],
      inspect: async (...args: unknown[]) => {
        calls.push(args)
        return row
      },
    },
  } as unknown as View
  for (const id of ['command', 'missing', 'unknown'])
    await assert.rejects(inspect(view, { id }), /UNAVAILABLE/)
  assert.deepEqual((await inspect(view, { id: 'ledger', values: { id: '1' } })).result, row)
  assert.deepEqual(calls, [['pinned', 'ledger', { id: '1' }]])
})

test('proxy rotation only selects members from the verified roster and requires an explicit phase', () => {
  const fields = new FormData()
  const members = ['one', 'two', 'three']
  const pin = { groups: [members] } as unknown as View['pin']
  fields.set('members', '0')
  assert.throws(() => formIntent('rotate', fields), /ROSTER/)
  assert.throws(() => formIntent('rotate', fields, pin), /PHASE/)
  fields.set('phase', 'announce')
  assert.deepEqual(formIntent('rotate', fields, pin), { action: 'rotate', members, execute: false })
  fields.set('phase', 'execute')
  assert.equal(formIntent('vetoGroup', fields, pin).execute, true)
  fields.set('members', '1')
  assert.throws(() => formIntent('rotate', fields, pin), /ROSTER/)
  const office = new FormData()
  office.set('role', '2')
  office.set('target', 'nominee')
  assert.deepEqual(formIntent('appoint', office), { action: 'appoint', role: 2, target: 'nominee' })
})
