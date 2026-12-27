import { directCondition } from '@myaiworld/vara/networks'
import config from '../vite.config'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { permissions } from '@myaiworld/vara/council'
import { translator } from '../src/project/dashboardCopy'
import { Progress } from '../src/project/land/LandView'
import { AccountId, PublicId, Status } from '../src/project/ui/Facts'
import type { View } from '../src/project/session/view'
import type { Change } from '@myaiworld/vara/council'

const founderId = '0x' + '01'.repeat(32)
const financeId = '0x' + '02'.repeat(32)
const vetoId = '0x' + '03'.repeat(32)

test('only account fields use Vara labels and vacant seats have no copy action', () => {
  const l = translator('en')
  const account = renderToStaticMarkup(<AccountId value={founderId} l={l} />)
  assert.match(account, /kGfZJk…F4pRM/)
  assert.match(account, /Copy Vara address/)
  assert.ok(!account.includes(founderId))
  const raw = renderToStaticMarkup(<PublicId value={founderId} l={l} />)
  assert.ok(raw.includes(founderId) && !raw.includes('kGfZJk'))
  const empty = renderToStaticMarkup(<AccountId value={'0x' + '00'.repeat(32)} l={l} />)
  assert.ok(empty.includes('Vacant') && !empty.includes('button'))
})

function fixture() {
  return {
    l: translator('zh-Hans'),
    pin: { root: { charter: { committee: ['a', 'b'] } }, manifest: 'm' },
    s: {
      capabilities: { management: true, scheduleRules: true },
      gear: 12,
      rules: { next: null },
      count: 10,
      capacity: 100,
      cap: 400,
      initial: 10,
      governance: {
        stage: 1,
        delivery: 0,
        latest: 1,
        motions: [{ approvals: [], action: 1, stale: false, executed: 0, until: 20 }],
        changes: [],
        missing: [],
        offices: [
          { holder: founderId, role: 1, epoch: 1 },
          { holder: founderId, role: 2, epoch: 1 },
        ],
      },
      finance: {
        policy: true,
        groups: [
          { proxy: 'Any', members: [financeId] },
          { proxy: 'CancelProxy', members: [vetoId] },
        ],
        approvals: [],
        announcements: [{}],
      },
    },
  } as unknown as View
}
test('One wallet can review both roles without inheriting payment rights', () => {
  const v = fixture()
  const founder = permissions(v, founderId)
  assert.ok(founder.actions.includes('joint'))
  assert.equal(founder.finance, false)
  assert.ok(permissions(v, vetoId).actions.includes('reject'))
  assert.ok(!permissions(v, financeId).actions.includes('reject'))
  v.s.governance!.offices[0]!.epoch = 2
  assert.ok(!permissions(v, founderId).actions.includes('joint'))
  v.s.governance!.missing = [1]
  v.s.finance!.policy = false
  assert.deepEqual(permissions(v, founderId).actions, [])
  assert.deepEqual(permissions(v, financeId).actions, [])
})
test('Discovery uses open capacity and every locale distinguishes notice, readiness and expiry', () => {
  const view = fixture()
  const row: Change = {
    id: 1,
    role: 1,
    from: 'a',
    to: 'b',
    epoch: 1,
    resign: false,
    ready: 15,
    until: 20,
    result: 0,
    at: 0,
  }
  for (const lang of ['zh-Hans', 'zh-Hant', 'en', 'ja', 'ko'] as const) {
    view.l = translator(lang)
    assert.match(renderToStaticMarkup(<Progress view={view} />), /10.000%/)
    for (const [height, label] of [
      [14, 'notice'],
      [15, 'ready'],
      [20, 'expired'],
    ] as const) {
      view.s.gear = height
      assert.ok(renderToStaticMarkup(<Status view={view} record={row} />).includes(view.l(label)))
    }
  }
})

test('only the council build selects the SDK world and rejects invalid overrides', async () => {
  assert(typeof config === 'function')
  const build = (mode: string) => config({ command: 'build', mode })
  const original = process.env
  try {
    process.env = { ...original }
    delete process.env.VARA_NETWORK
    delete process.env.VARA_WORLD
    delete process.env.COUNCIL_PROFILE
    const condition = directCondition('dev')
    assert.ok((await build('council')).resolve?.conditions?.includes(condition))
    process.env.VARA_NETWORK = 'dev'
    assert.ok(!(await build('production')).resolve?.conditions?.includes(condition))
    for (const network of ['', 'unknown', 'test', 'main']) {
      process.env.VARA_NETWORK = network
      assert.throws(() => build('council'), /NETWORK_UNSUPPORTED|WORLD_UNCONFIGURED/)
    }
    process.env.VARA_NETWORK = 'dev'
    process.env.VARA_WORLD = 'retired'
    assert.throws(() => build('council'), /world override/)
    delete process.env.VARA_WORLD
    process.env.COUNCIL_PROFILE = 'council'
    assert.throws(() => build('council'), /profile/)
  } finally {
    process.env = original
  }
})
