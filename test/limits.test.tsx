import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { permissions, type Preview, type Motion } from '@myaiworld/vara/council'
import { LimitPanel } from '../src/project/governance/Limits'
import { limitState, previewLimits } from '../src/project/governance/parameters'
import {RuleForm} from '../src/project/duties/RuleForm'
import { ManagementDiff } from '../src/project/duties/ManagementDiff'
import { formIntent } from '../src/project/duties/intent'
import { messages, type Locale } from '../src/shared/i18n'
import { translator } from '../src/project/dashboardCopy'
import { managementCopy } from '../src/project/duties/managementCopy'
import type { View } from '../src/project/session/view'

const techId = '0x' + '01'.repeat(32)
const leadId = '0x' + '02'.repeat(32)
const visitorId = '0x' + '03'.repeat(32)
const aId = '0x' + '04'.repeat(32)
const bId = '0x' + '05'.repeat(32)
const residentId = '0x' + '06'.repeat(32)

const hard = { survey: 20, entries: 64, players: 8, buy: 1024, steps: 4096 }
const current = { values: hard, version: 3, decision: '0x1234', scheduled: 2, start: 16 }
const change = { parent: 3, start: 100, values: { survey: 12, entries: 32, players: 6, buy: 4, steps: 257 } }
function viewFor(locale: Locale) {
  return {
    l: translator(locale),
    client: {},
    pin: { abi: 31, root: { charter: { committee: [aId, bId] } } },
    s: {
      gear: 50,
      limitNotice: 12,
      capabilities: { management: true },
      rules: {},
      governance: {
        stage: 1,
        motions: [],
        delivery: 0,
        missing: [],
        changes: [],
        offices: [
          { role: 1, holder: techId },
          { role: 2, holder: leadId },
        ],
      },
      limits: {
        hard,
        current,
        round: current,
        next: null,
        playersUsed: 3,
        entriesUsed: 60,
        remaining: 4,
      },
    },
  } as unknown as View
}

test('only G1 leadership schedules directly, G2 and G3 propose and a pending version blocks both', () => {
  const v = viewFor('en')
  const roles = (who: string) => permissions(v, who)
  assert.ok(roles(leadId).actions.includes('scheduleLimits'))
  assert.ok(!roles(techId).actions.includes('scheduleLimits'))
  assert.ok(!roles(visitorId).actions.includes('proposeLimits'))
  v.s.governance!.stage = 2
  assert.ok(roles(aId).actions.includes('proposeLimits'))
  assert.ok(!roles(leadId).actions.includes('scheduleLimits'))
  v.s.governance!.stage = 3
  assert.ok(roles(residentId).voterSubmission)
  assert.ok(roles(residentId).actions.includes('proposeLimits'))
  v.s.limits!.next = { ...current, version: 4 }
  assert.ok(!roles(residentId).actions.includes('proposeLimits'))
  v.s.governance!.stage = 1
  assert.ok(!roles(leadId).actions.includes('scheduleLimits'))
})

test('typed inputs, ballot evidence and limit comparisons in all languages', () => {
  const form = new FormData()
  for (const [name, n] of Object.entries({ parent: 3, start: 100, ...change.values }))
    form.set(name, String(n))
  const terms = formIntent('scheduleLimits', form)
  assert.deepEqual(terms, { action: 'scheduleLimits', limits: change })
  form.set('token', '89')
  form.set('version', '4')
  assert.deepEqual(formIntent('proposeLimits', form), {
    action: 'proposeLimits',
    token: '89',
    version: '4',
    limits: change,
  })
  form.set('survey', '33')
  assert.throws(() => formIntent('scheduleLimits', form), /WORLD_LIMITS/)
  form.set('survey', '2.2')
  assert.throws(() => formIntent('scheduleLimits', form), /INTEGER/)
  const names = new Set()
  for (const locale of Object.keys(messages) as Locale[]) {
    const view = viewFor(locale),
      m = managementCopy(messages[locale])
    const panel = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <LimitPanel view={view} />
      </QueryClientProvider>,
    )
    assert.ok(
      panel.includes('60/64') &&
        panel.includes(view.l('ceiling')) &&
        panel.includes(view.l('perTrip')) &&
        panel.includes(view.l('freeEntries') + ' 4'),
    )
    names.add(view.l('limits'))
    for (const action of ['proposeLimits', 'scheduleLimits'] as const) {
      const fields = renderToStaticMarkup(
        <RuleForm action={action} view={{...view,m}} busy={false} voter={action==='proposeLimits'} dirty={()=>{}} prepare={()=>{}}/>,
      )
      assert.equal(fields.includes('name="token"'),action==='proposeLimits')
      for(const limit of Object.values(hard))assert.ok(fields.includes('1–'+limit))
      assert.ok(fields.includes('name="start"'))
    }
    for (const evidence of [{ limits: change }, { motion: { limits: change } }]) {
      const preview = { details: { evidence } } as unknown as Preview
      assert.deepEqual(previewLimits(preview), change)
      const diff = renderToStaticMarkup(
        <ManagementDiff terms={{ action: 'approve', id: 1 }} preview={preview} view={view} m={m} />,
      )
      for (const text of ['20 → 12', '64 → 32', '8 → 6', '1024 → 4', '4096 → 257', 'Gear 100'])
        assert.ok(diff.includes(text))
    }
  }
  assert.equal(names.size, 5)
})

test('dispatch is unconfirmed until the matching World decision, version, height and quantities exist', () => {
  const m = { limits: change, digest: '0x1234' } as Motion
  const row = { ...current, start: change.start, version: 4, values: change.values }
  assert.equal(limitState(m, null, 102), 'dispatch')
  for (const diff of [{ start: 99 }, { version: 5 }, { values: hard }, { decision: '0xabcd' }])
    assert.equal(limitState(m, { ...row, ...diff }, 102), 'dispatch')
  assert.equal(limitState(m, row, 99), 'waitingLimits')
  assert.equal(limitState(m, row, 100), 'active')
  assert.equal(limitState(m, row, 120, 5), 'priorLimits')
})
