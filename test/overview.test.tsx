import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { World } from '@myaiworld/vara/council'
import { agenda, barWidths, rankedOrigins, revealedShare } from '../src/project/overview/data'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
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
