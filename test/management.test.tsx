import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { permissions } from '@myaiworld/vara/council'
import {RuleForm} from '../src/project/duties/RuleForm'
import { ManagementDiff } from '../src/project/duties/ManagementDiff'
import { formIntent } from '../src/project/duties/intent'
import { managementCopy } from '../src/project/duties/managementCopy'
import { messages, type Locale } from '../src/shared/i18n'
import { translator } from '../src/project/dashboardCopy'
import type { View } from '../src/project/session/view'
import type { Preview } from '@myaiworld/vara/council'

const techId = '0x' + '01'.repeat(32)
const leaderId = '0x' + '02'.repeat(32)
const treasurerId = '0x' + '03'.repeat(32)

function fixture(locale: Locale) {
  return {
    l: translator(locale),
    pin: { abi: 29, root: { charter: { committee: ['a', 'b'] } } },
    s: {
      capabilities: { management: true, scheduleRules: true },
      gear: 8,
      vault: { finance: treasurerId, available: '1' },
      rules: {
        version: 2,
        explore: '',
        buy: '',
        birth: '1',
        travel: '2',
        transfer: '3',
        window: 4,
      },
      governance: {
        motions: [],
        changes: [],
        missing: [],
        stage: 1,
        delivery: 0,
        offices: [
          { role: 1, holder: techId },
          { role: 2, holder: leaderId },
        ],
      },
    },
  } as unknown as View
}
test('vault, governance and stake permissions remain distinct across deployed profiles', () => {
  const view = fixture('en')
  const actions = (who: string) => permissions(view, who).actions
  assert.ok(actions(leaderId).includes('scheduleRules'))
  assert.ok(actions(leaderId).includes('cancelBurn'))
  assert.ok(!actions(leaderId).includes('confirmBurn'))
  assert.ok(actions(treasurerId).includes('spend'))
  assert.ok(!actions(treasurerId).includes('scheduleBurn'))
  assert.ok(actions(techId).includes('transferReview'))
  delete view.s.vault
  assert.ok(!actions(treasurerId).includes('deposit'))
  assert.ok(actions(treasurerId).includes('lockStake'))
  assert.ok(actions(treasurerId).includes('voteStage'))
  view.pin.root.charter!.committee = ['0x' + '00'.repeat(32), '0x' + '00'.repeat(32)]
  assert.ok(!actions(treasurerId).includes('voteStage'))
})
test('all five locales show each proposed rule and distinguish unavailable prior values from zero', () => {
  const form = new FormData()
  form.set('parent', '2')
  form.set('start', '56')
  for (const name of ['explore', 'buy', 'birth', 'transfer', 'travel']) {
    form.set(name, '0.00000000001')
    form.set(name + 'Burn', '0')
  }
  for (const name of ['priority', 'window', 'ttl', 'cooldown', 'proof']) form.set(name, '123')
  form.set('observation', '4')
  form.set('grace', '8')
  const terms = formIntent('scheduleRules', form)
  assert.deepEqual(terms.rules?.windows, [123, 123, 123, 123, 123, 4, 8])
  const names = new Set<string>()
  for (const locale of Object.keys(messages) as Locale[]) {
    const view = fixture(locale)
    const m = managementCopy(messages[locale])
    const preview = {
      details: { evidence: { rules: view.s.rules } },
    } as Preview
    const fields = renderToStaticMarkup(
      <RuleForm action="scheduleRules" view={{...view,m}} busy={false} voter={false} dirty={()=>{}} prepare={()=>{}}/>,
    )
    assert.equal(fields.match(/<input/g)?.length, 17)
    assert.doesNotMatch(fields, /name="(hash|start)"/)
    assert.ok(fields.includes(view.l('scheduleError')))
    assert.ok(fields.includes(m('observation')) && fields.includes(m('grace')))
    names.add(m('scheduleRules'))
    const diff = renderToStaticMarkup(
      <ManagementDiff terms={terms} preview={preview} view={view} m={m} />,
    )
    assert.equal(diff.match(/→ 0.00000000001/g)?.length, 5)
    assert.equal(diff.match(/— → 0<\/dd>/g)?.length, 5)
    assert.equal(diff.match(/→ 123/g)?.length, 5)
  }
  assert.equal(names.size, 5)
  form.set('start', '1e3')
  assert.throws(() => formIntent('scheduleRules', form), /INTEGER/)
})

test('recovery forms preserve decimal order keys and signed coordinates', () => {
  const fields = new FormData()
  fields.set('ledger', '4')
  fields.set('payer', 'account')
  fields.set('nonce', '340282366920938463463374607431768211455')
  fields.set('index', '0')
  assert.deepEqual(formIntent('retryPayment', fields), {
    action: 'retryPayment',
    ledger: 4,
    payer: 'account',
    index: 0,
    nonce: '340282366920938463463374607431768211455',
  })
  const point = new FormData()
  point.set('x', '-128')
  point.set('z', '0')
  assert.deepEqual(formIntent('deliverStock', point).point, { x: -128, z: 0 })
  point.set('x', '3e3')
  assert.throws(() => formIntent('deliverStock', point), /COORDINATE/)
})

test('ledger bookmarks preserve the selected role and reject unknown ledgers', () => {
  for (const id of ['world','4']) {
    const form = new FormData()
    form.set('ledger',id)
    assert.equal(formIntent('closeAction',form).ledger,4)
    form.set('ledger','unknown')
    assert.throws(()=>formIntent('closeAction',form),/LEDGER/)
  }
})
