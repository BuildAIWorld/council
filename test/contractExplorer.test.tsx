import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { ContractExplorer } from '../src/project/explorer/ContractExplorer'
import { ExplorerResult } from '../src/project/ui/ExplorerResult'
import type { ExplorerMethod } from '@myaiworld/vara/council'
import { translator } from '../src/project/dashboardCopy'
import { languages, type Locale } from '../src/shared/i18n'
import type { View } from '../src/project/session/view'

const base: ExplorerMethod = {
  program: 'world-registry',
  role: 0,
  id: 'world-registry:Directory.Descriptor',
  address: '0x' + 'a'.repeat(64),
  method: 'Directory.Descriptor',
  section: 0,
  kind: 'read',
  signature: '',
  output: 'H256',
  source: 'read',
  actions: [],
  fields: [],
}
function render(catalog: ExplorerMethod[], query: string, locale: Locale = 'en', allowed = false) {
  const view = {
    writable: true,
    permissions: allowed ? { actions: ['retryPayment'] } : undefined,
    pin: { root: { charter: {} } },
    l: translator(locale),
    s: {
      capabilities: { management: true, scheduleRules: true },
      hash: base.address,
      governance: { missing: [] },
    },
    params: new URLSearchParams(query),
    client: { catalog },
    link: (_: number, fields: Record<string, string>) => '/project?' + new URLSearchParams(fields),
  } as unknown as View
  return renderToStaticMarkup(
    <MemoryRouter>
      <ContractExplorer view={view} locale={locale} section={0} />
    </MemoryRouter>,
  )
}

test('program links include methods from other sections, including role zero and undeployed slots', () => {
  const rows = [
    base,
    { ...base, section: 2, id: 'status', method: 'Admission.Status' },
    { ...base, role: 10, program: 'treasury', address: null, id: 'vault', method: 'Vault.Summary' },
  ]
  const registry = render(rows, 'program=0')
  assert.match(registry, /Admission.Status/)
  assert.doesNotMatch(registry, /Vault.Summary/)
  const treasury = render(rows, 'program=10')
  assert.equal(render(rows, 'program=treasury'), treasury)
  assert.match(treasury, /Not deployed in this world/)
  assert.doesNotMatch(treasury, /<form|Directory.Descriptor/)
})

test('forms link to dedicated duties only, never for pinned blocks or callbacks', () => {
  const row = {
    ...base,
    kind: 'write' as const,
    method: 'Settlement.RetryPayment',
    role: 4,
    program: 'world',
    actions: ['retryPayment'],
  }
  assert.doesNotMatch(render([row], ''), /duties=|<form/)
  assert.match(render([row], '', 'en', true), /duties=1&amp;action=retryPayment&amp;ledger=world/)
  assert.doesNotMatch(render([row], 'at=hash', 'en', true), /href=|<form/)
  const blocked = render([{ ...row, kind: 'callback', source: 'WorldRegistry' }], '')
  assert.match(blocked, /WorldRegistry/)
  assert.doesNotMatch(blocked, /href=|<form/)
})

test('five languages render query fields, exact amounts and escaped untrusted text', () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const page = render([{ ...base, fields: [{ name: 'nonce', type: 'u128' }] }], '', locale)
    assert.match(page, /name="nonce"/)
    const result = renderToStaticMarkup(
      <ExplorerResult
        locale={locale}
        names="finance received deposited locked pendingBurn withdrawn available burned"
        value={['<script>', '340282366920938463463374607431768211455', 0, 0, 0, 0, 0, 0]}
        empty="—"
      />,
    )
    assert.match(result, /340282366920938463463374607431768211455/)
    assert.match(result, /&lt;script&gt;/)
    assert.doesNotMatch(result, /undefined/)
  }
})

test('partition fields distinguish the routing scope, title and browser section in every locale', async () => {
  const { fieldName, copy } = await import('../src/project/explorer/explorerCopy')
  const { resultName } = await import('../src/project/explorer/explorerResults')
  for (const locale of Object.keys(languages) as Locale[]) {
    assert.notEqual(fieldName(locale, 'scope'), copy(locale)('scope'))
    assert.notEqual(resultName(locale, 'title'), copy(locale)('title'))
    for (const field of ['scope', 'source', 'group', 'kind', 'y'])
      assert.notEqual(fieldName(locale, field), field)
    for (const field of ['storage', 'vertices', 'sealed', 'head', 'remaining', 'serials'])
      assert.notEqual(resultName(locale, field), field)
  }
})
