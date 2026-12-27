import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { World } from '@myaiworld/vara/council'
import { agenda, barWidths, rankedOrigins, revealedShare } from '../src/project/overview/data'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { Programs, programMetadata } from '../src/project/overview/Programs'
import { programGuide } from '../src/project/overview/programCopy'
import { Round } from '../src/project/overview/Overview'
import { Origins } from '../src/project/overview/Origins'
import { translator } from '../src/project/dashboardCopy'
import type { View } from '../src/project/session/view'

test('Origin ranking preserves stable identifiers even if coordinates or counts coincide', () => {
  const rows = [0, 3, 3].map((residents) => ({ x: -1, z: 4, residents }))
  assert.deepEqual(
    rankedOrigins(rows).map((p) => p.id),
    ['02', '03', '01'],
  )
  assert.deepEqual(rankedOrigins([]), [])
  assert.equal(rows[0]!.residents, 0)
})
test('Settlement scales exact decimal strings without inferring a total or filling gaps', () => {
  assert.deepEqual(barWidths(['0', '0.0000', undefined]), [0, 0, undefined])
  assert.deepEqual(barWidths(['10.000', '2.5', '0.01', '—']), [100, 25, 0.1, undefined])
  assert.deepEqual(barWidths(['1' + '0'.repeat(330), '5' + '0'.repeat(329)]), [100, 50])
  assert.deepEqual(barWidths(['0.000000000001', '0.000000000004']), [25, 100])
})
test('Exploration distinguishes zero, small and invalid ratios', () => {
  assert.equal(revealedShare(0, 10), '0.000%')
  assert.equal(revealedShare(1, 39765626880), '<0.001%')
  assert.equal(revealedShare(0, 0), '—')
  assert.equal(revealedShare(11, 10), '—')
})
test('Agenda separates Gear deadlines from native notices and gaps from empty results', () => {
  const s = {
    gear: 55,
    governance: {
      motions: [
        { id: 1, until: 56 },
        { id: 2, until: 55 },
        { id: 3, stale: true, until: 62 },
      ],
      changes: [{ id: 1, until: 60 }],
      latest: 6,
      latestChange: 1,
      missing: [],
    },
    finance: { announcements: [{ ready: 1 }] },
  } as unknown as World
  const { count, partial, notices } = agenda(s)
  assert.equal(count, 3)
  assert.ok(partial)
  assert.deepEqual(
    notices.map((n) => n.until),
    [56, 60],
  )
  s.governance!.missing.push(4)
  assert.equal(agenda(s).count, null)
  s.governance!.missing = []
  s.gear = 70
  s.finance!.announcements = []
  assert.equal(agenda(s).count, 0)
  s.finance = null
  assert.equal(agenda(s).count, null)
})

test('The open round keeps its own capacity and an empty origin list requires no observation', () => {
  const view = {
    l: translator('zh-Hans'),
    locale: 'zh-Hans',
    link: () => '/project',
    s: {
      origins: [],
      initial: 65536,
      capacity: 100000,
      count: 3,
      round: 7,
      deadline: 0,
      limits: {
        round: { version: 2, values: { players: 4, entries: 24 } },
        current: { version: 3, values: { players: 8, entries: 64 } },
        playersUsed: 2,
        entriesUsed: 10,
      },
    },
  } as unknown as View
  const render = () =>
    renderToStaticMarkup(
      <MemoryRouter>
        <Round view={view} />
        <Origins view={view} />
      </MemoryRouter>,
    )
  assert.match(render(), /尚未开轮/)
  view.s.deadline = 100
  const html = render()
  assert.match(html, /Gear 100 · v2/)
  assert.match(html, /2 \/ 4/)
  assert.match(html, /10 \/ 24/)
  assert.match(html, /暂无记录/)
})

test('Program cards count distinct SDK methods and reject ambiguous addresses', () => {
  const address = '0x' + '12'.repeat(32)
  const row = { role: 4, address, kind: 'read', id: 'readA' } as const
  const catalog = [
    row, row,
    { ...row, id: 'writeB', kind: 'write' },
    { ...row, id: 'callbackC', kind: 'callback' },
    { ...row, id: 'gameD', kind: 'game' },
    { ...row, id: 'constructorE', kind: 'constructor' },
    { ...row, id: 'deployF', kind: 'deployment' },
    { ...row, id: 'elsewhere', role: 0, address: '0x' + '34'.repeat(32) },
  ] as const
  assert.deepEqual(programMetadata(4, catalog), { address, reads: 1, writes: 1 })
  assert.deepEqual(programMetadata(4, [row]), { address, reads: 1, writes: 0 })
  assert.equal(programMetadata(7, catalog), undefined)
  assert.equal(programMetadata(4), undefined)
  for (const conflict of [null, '', '0xbad', '0x' + '00'.repeat(32), '0x' + '34'.repeat(32)]) {
    assert.equal(programMetadata(4, [row, { ...row, address: conflict }])?.address, undefined)
    assert.equal(programMetadata(4, [{ ...row, address: conflict }, row])?.address, undefined)
  }
})

test('Card ABI follows the verified deployment and never falls back to a release number', () => {
  const code = '0x' + 'ad'.repeat(32)
  const render = (abi?: number) => {
    const view = {
      pin: { codes: [code], abi, deployment: 123 },
      client: {},
      locale: 'en',
      l: translator('en'),
    } as unknown as View
    return renderToStaticMarkup(<MemoryRouter><Programs view={view} /></MemoryRouter>)
  }
  for (const abi of [6, 87]) {
    const html = render(abi)
    assert.ok(html.includes('ABI ' + abi))
    assert.equal(html.match(/class="program-card"/g)?.length, 1)
    assert.ok(html.includes('Program ID</span><strong>Unverified'))
    assert.equal(html.split(code).length, 2) // Code ID only.
    assert.equal(html.match(/<b>—<\/b>/g)?.length, 2)
    assert.doesNotMatch(html, /href=|ABI 123/)
  }
  assert.match(render(), /ABI Unverified/)
  assert.match(render(0), /ABI Unverified/)
})

test('Unknown modules keep their SDK names and five-language descriptions have a fallback', () => {
  for (const locale of ['zh-Hans', 'zh-Hant', 'en', 'ja', 'ko'] as const) {
    const fallback = programGuide('new-role', 'New role', locale)
    assert.equal(fallback.name, 'New role')
    assert.ok(fallback.description)
    assert.notEqual(programGuide('message', 'Message', locale).description, fallback.description)
  }
})
