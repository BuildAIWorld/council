// Read-only integration against the installed SDK and its current verified deployment.
import { address, councilTarget, createCouncilClient, programs } from '@myaiworld/vara/council'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

async function checkLoading(page) {
  const status = page.locator('.project-loading[role=status]')
  await status.waitFor()
  assert.equal(await status.innerText(), '正在载入世界')
  for (const [width, height] of [[1280, 800], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height })
    const box = await status.boundingBox()
    assert.ok(Math.abs(box.x + box.width / 2 - width / 2) < 1)
    assert.ok(Math.abs(box.y + box.height / 2 - height / 2) < 1)
  }
  const animation = () => status.locator('.loading-globe').evaluate(
    (el) => getComputedStyle(el, '::before').animationName,
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await animation(), 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(await animation(), 'globe-orbit')
  await page.setViewportSize({ width: 1280, height: 800 })
}

async function aligned(page) {
  const offsets = await page.locator('.query-row').evaluateAll((forms) =>
    forms.flatMap((form) => {
      if (getComputedStyle(form).display !== 'grid') return []
      const controls = [...form.querySelectorAll('select,input,button')].map((el) =>
        el.getBoundingClientRect(),
      )
      const b = controls.pop()
      return controls
        .filter((r) => r.bottom > b.top)
        .map((r) => Math.max(Math.abs(r.top - b.top), Math.abs(r.bottom - b.bottom)))
    }),
  )
  assert.ok(
    offsets.every((n) => n <= 1),
    JSON.stringify(offsets),
  )
}
const base = 'http://127.0.0.1:4178/#/project'
globalThis.location = { origin: new URL(base).origin }
const selection = { environment: process.env.VARA_NETWORK ?? 'dev' }
const game = councilTarget(selection)
const client = await createCouncilClient(selection)
const pin = client.deployment
const { snapshot, descriptor } = await (async () => {
  try {
    const snapshot = await client.snapshot()
    const read = (method, params) => {
      const row = client.catalog.find((item) => item.method === method)
      assert.equal(row.kind, 'read')
      return client.inspect(snapshot.hash, row.id, params)
    }
    const [abi, code] = await read('Partitions.Manifest', {})
    assert.equal(abi, pin.abi)
    assert.equal(code, pin.partitionCode)
    const [, cap, count, centers] = await read('GeographyView.Territory', {})
    assert.equal(Number(cap), 400_000_000)
    assert.equal(Number(count), snapshot.count)
    assert.deepEqual(centers, pin.centers)
    const [region, local] = await read('GeographyView.TileRegion', { offset: '0' })
    assert.ok(Number(region) > 0 && Number(local) === 0)
    assert.equal(await read('GeographyView.TileRegion', { offset: String(count) }), null)
    assert.deepEqual(snapshot.origins.map(({ x, z }) => [x, z]), centers)
    assert.deepEqual(await read('WorldAtlas.Origin', {}), [8, 6])
    const generated = await read('GeographyView.Generated', {})
    const resources = await read('Estate.Resources', {})
    const supply = await read('Estate.Supply', {})
    assert.deepEqual(resources.map(([id, name, , , renewable]) => [id, name, renewable]), [
      [0, 'wood', false],
      [1, 'ore', false],
    ])
    assert.equal(supply.length, resources.length)
    for (const [id, confirmed, ...balances] of supply) {
      assert.equal(confirmed, generated[id])
      assert.equal(balances.length, 5)
      assert.equal(balances.reduce((sum, value) => sum + BigInt(value), 0n), BigInt(confirmed))
    }
    const ids = []
    const regions = new Set()
    for (const point of snapshot.origins) {
      const origin = await client.land(snapshot.hash, point, 1)
      assert.ok(origin.revealed)
      const [xy, , , region] = await read('WorldGrid.Locate', { plot: String(origin.plot) })
      assert.deepEqual(xy, [point.x, point.z])
      regions.add(region)
      ids.push(origin.plot)
    }
    for (const region of regions)
      assert.ok(await read('Partitions.Route', { scope: String(region) }))
    const plots = { ids: ids.join(',') }
    const titles = await read('Estate.Page', plots)
    const overlays = await read('Estate.Overlay', plots)
    assert.equal(titles.length, ids.length)
    assert.equal(overlays.length, ids.length)
    for (const [i, [title, stock]] of overlays.entries()) {
      const [owner, revision, wood, ore, prepared] = titles[i]
      assert.equal(owner, title?.[0] ?? '0')
      assert.equal(revision, title?.[2] ?? '0')
      assert.equal(prepared, title?.[1] ?? false)
      if (stock) assert.deepEqual(stock, [wood, ore])
      assert.ok(wood >= 0 && ore >= 0)
    }
    for (const method of ['WorldRecords.Pending', 'Records.Pending', 'Ledger.Backlog'])
      assert.ok(Array.isArray(await read(method, {})))
    assert.ok(!client.catalog.some(row => row.method === 'Rounds.Witness'))
    const [version, registration, observation, grace] = await read('Rounds.RoundTerms', {})
    const windows = snapshot.rules.windows
    assert.equal(windows.length, 7)
    assert.equal(version, snapshot.rules.version)
    assert.deepEqual([registration, observation, grace], [windows[1], windows[5], windows[6]])
    const [, , first, last] = await read('Rounds.Inputs', { round: '0' })
    const summary = await read('WorldActivity.Summary', { round: '0' })
    assert.equal(summary[0], 3)
    assert.equal(first[0], summary[1])
    assert.equal(last[0], summary[2] - 1)
    assert.equal(summary[2] - summary[1], pin.survey[1])
    assert.ok(summary[8])
    const directory = client.catalog.find((row) => row.method === 'Directory.Descriptor')
    return { snapshot, descriptor: await client.inspect(snapshot.hash, directory.id, {}) }
  } finally {
    client.close()
  }
})()
const [spec, , peers] = descriptor
const deployed = programs(pin)
assert.deepEqual(spec[2], pin.codes)
assert.equal(peers.length, deployed.length)
const managed = !!snapshot.capabilities?.management
const rpc = game.rpc
assert.equal(new URL(rpc).port, '9944')
assert.equal(pin.block, game.first)
assert.equal(pin.root.origin, game.world)
assert.equal(pin.root.address, game.registry)
const browser = await chromium.launch({ channel: 'chrome' })
let page
try {
  page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(10000)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => { window.copiedProgramId = value } },
    })
  })
  const errors = []
  assert.equal(pin.abi, 45)
  assert.equal(game.revision, 11)
  assert.ok(managed)
  const published = client.catalog.filter((row) => row.kind === 'write')
  assert.equal(published.length, 32)
  assert.equal(new Set(published.flatMap((row) => row.actions)).size, 36)
  assert.ok(client.catalog.every((row) => row.kind === 'write' || !row.actions.length))
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4178/')) errors.push(r.url())
  })
  let disconnected = false
  const firstRead = Promise.withResolvers()
  await page.routeWebSocket('**', async (ws) => {
    assert.equal(new URL(ws.url()).origin, rpc)
    await firstRead.promise
    if (disconnected) void ws.close()
    else ws.connectToServer()
  })
  await page.goto(base.split('#')[0])
  const play = page.locator('a.play-game')
  assert.equal(await play.getAttribute('href'), 'http://127.0.0.1:4177/#/vara')
  const dashboard = Promise.withResolvers()
  await page.route('**/Dashboard-*.js', async (route) => {
    await dashboard.promise
    await route.continue()
  }, { times: 1 })
  await page.goto(base)
  await checkLoading(page)
  dashboard.resolve()
  await page.locator('.dashboard .project-loading').waitFor()
  await checkLoading(page)
  await page.locator('.council-tabs a').last().click()
  await page.locator('.project-loading ~ article').waitFor()
  await checkLoading(page)
  await page.locator('.council-tabs a').first().click()
  const messages = new Set()
  for (const locale of ['en', 'zh-Hant', 'ko', 'ja', 'zh-Hans']) {
    await page.locator('.language select').selectOption(locale)
    messages.add(await page.locator('.project-loading').innerText())
  }
  assert.equal(messages.size, 5)
  firstRead.resolve()
  const title = page.locator('.dashboard h1')
  const world = page.locator('.council-bar .chain-trigger')
  const menu = page.locator('.chain-menu')
  const tabs = page.locator('.council-tabs a')
  const stats = page.locator('.indicators strong')
  await stats.first().waitFor()
  assert.equal(await page.locator('.project-loading').count(), 0)
  assert.equal(await page.locator('.wallet').isDisabled(), !managed)
  if (managed) {
    const cards = page.locator('.program-card')
    await cards.last().waitFor()
    assert.equal(await cards.count(), deployed.length)
    assert.equal(await page.locator('#programs-title span').innerText(), String(deployed.length))
    for (const { id, role, code, label } of deployed) {
      const card = cards.nth(role)
      assert.equal(await card.getAttribute('data-program'), id)
      assert.ok((await card.locator('.program-title').innerText()).includes(label))
      assert.equal(await card.locator('.program-abi').innerText(), 'ABI ' + pin.abi)
      const ids = await card.locator('.id-value').evaluateAll((buttons) => buttons.map((b) => b.title))
      assert.deepEqual(ids, [peers[role], code])
      const counts = await card.locator('.program-stats b').allInnerTexts()
      assert.deepEqual(counts, ['read', 'write'].map((kind) => String(new Set(
        client.catalog.filter((m) => m.role === role && m.kind === kind).map((m) => m.id),
      ).size)))
    }
    const message = deployed.find((p) => p.id === 'message')
    const card = cards.nth(message.role)
    await card.locator('summary').focus()
    await page.keyboard.press('Enter')
    for (const [i, expected] of [peers[message.role], message.code].entries()) {
      const row = card.locator('.program-id').nth(i)
      await row.locator('.id-value').click()
      assert.equal(await row.locator('.id-value').innerText(), expected)
      await row.locator('button').last().click()
      assert.equal(await page.evaluate(() => window.copiedProgramId), expected)
    }
    await page.locator('[data-program="treasury"] a').click()
    await page.locator('.cx-detail h3').filter({ hasText: 'Vault.Summary' }).waitFor()
    await page.locator('.cx-detail form button').click()
    await page.locator('.cx-result').waitFor()
    await page.locator('.treasury .vault-total').waitFor()
    assert.equal(await page.locator('.task-actions a, .cx-detail a[href*="duties="]').count(), 0)
    const beforeWallet = page.url()
    await page.locator('.wallet').click()
    await page.locator('.wallet-menu').getByText('未检测到兼容钱包。仍可公开浏览。').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.wallet:focus').waitFor()
    assert.equal(page.url(), beforeWallet)
    await tabs.first().click()
    await stats.first().waitFor()
  }
  const first = await world.getAttribute('data-world')
  assert.equal(first, game.world)
  assert.equal(await world.count(), 1)
  assert.equal(await stats.count(), 4)
  await page.locator('.origin-plot svg').waitFor()
  await page.getByRole('button', { name: '人数', exact: true }).click()
  const point = snapshot.origins.at(-1)
  await page.locator('.station select').selectOption(String(snapshot.origins.length - 1))
  const station = page.locator('.station .observation a')
  assert.ok((await station.innerText()).includes(point.x + ', ' + point.z))
  await page.getByRole('button', { name: '坐标', exact: true }).click()
  assert.ok((await station.innerText()).includes(point.x + ', ' + point.z))
  await world.click()
  await menu.getByRole('checkbox').uncheck()
  await menu.locator('.chain-actions button').click()
  assert.ok(await stats.first().isVisible())
  assert.equal(await page.locator('.project-loading').count(), 0)
  await menu.locator('.chain-actions button:enabled').waitFor()
  await menu.getByText('数据来源', { exact: true }).click()
  const source = menu.locator('details dl')
  for (const value of [game.registry, game.world, pin.birth, `${pin.abi} / ${pin.deployment}`, rpc])
    await source
      .getByText(value, { exact: true })
      .or(source.getByTitle(value, { exact: true }))
      .first()
      .waitFor()
  await source.getByText('居民合约', { exact: true }).waitFor()
  await page.getByText('数据来源', { exact: true }).click()
  await page.keyboard.press('Escape')
  await page.locator('.chain-trigger:focus').waitFor()
  assert.match(await world.innerText(), /已暂停/)
  await station.focus()
  await page.keyboard.press('Enter')
  await page.locator('.parcel-map').waitFor()
  await tabs.first().click()
  await stats.first().waitFor()
  await world.click()
  const hash = menu.locator('.id-value').first()
  const initialHash = await hash.getAttribute('title')
  await hash.click()
  assert.equal(await hash.innerText(), initialHash)
  await page.getByText('固定快照').click()
  await page.reload()
  await stats.first().waitFor()
  await world.click()
  assert.equal(await hash.getAttribute('title'), initialHash)
  assert.equal(await menu.getByRole('checkbox').count(), 0)
  await page.keyboard.press('Escape')
  assert.equal(new URLSearchParams(page.url().split('?')[1]).get('at'), initialHash)
  assert.ok(await page.locator('.wallet').isDisabled())
  const pinnedLink = await page.locator('[data-program="message"] a').getAttribute('href')
  const pinned = new URLSearchParams(pinnedLink.split('?')[1])
  assert.equal(pinned.get('at'), initialHash)
  assert.equal(pinned.get('world'), first)
  assert.equal(pinned.get('program'), 'message')
  await tabs.nth(3).click()
  await page.locator('.subnav a[href*="tab=rules"]').click()
  await page.locator('.group-picks').waitFor()
  assert.equal(await page.locator('.launch-rule,.edit-link').count(), 0)
  assert.equal(await page.locator('.task-actions a').count(), 0)
  await tabs.nth(5).click()
  const guide = page.locator('.guide-search')
  await guide.locator('input').fill('___missing___')
  await guide.locator('[role=status] p').waitFor()
  await guide.locator('input').fill('回应')
  await guide.locator('a').first().click()
  await page.locator('article details[open]').waitFor()
  assert.equal(new URLSearchParams(page.url().split('?')[1]).get('at'), initialHash)
  await page.getByText('最新快照').click()
  await tabs.first().click()
  await stats.first().waitFor()
  const names = ['世界概览', '居民与土地', '项目财务', '提案与规则', '岗位与交接', '公开回应']
  for (const [index, name] of names.entries()) {
    await tabs.nth(index).click()
    await page.getByRole('heading', { level: 1, name, exact: true }).waitFor()
    if (index === 3) {
      const nav = page.locator('.subnav')
      await page.locator('.stage-summary').waitFor()
      assert.equal(
        await page.locator('.diagnostics button').first().getAttribute('aria-expanded'),
        'false',
      )
      if (!snapshot.governance.latest) {
        await page.locator('.empty-motion').waitFor()
        assert.equal(await page.locator('a[href*="action=execute"]').count(), 0)
        assert.equal(await page.locator('.limit-summary dd').count(), 5)
      }
      await nav.locator('a[href*="tab=rules"]').click()
      const groups = page.locator('.group-picks button')
      await groups.first().waitFor()
      assert.equal(await groups.count(), 2)
      await groups.nth(1).click()
      await page.locator('.parameter-group').getByText('销毁比例', { exact: true }).waitFor()
      assert.equal(await page.locator('.parameter-row b').count(), 17)
      await page.locator('.rule-search input').fill('TVARA')
      assert.equal(await page.locator('.parameter-row b').count(), 5)
      assert.equal(await page.locator('.launch-rule, .edit-link').count(), 0)
      assert.equal(await page.locator('.rule-search input').inputValue(), 'TVARA')
      await page.locator('.rule-search input').fill('%')
      assert.equal(await page.locator('.parameter-row b').filter({ hasText: '%' }).count(), 5)
      await page.locator('.rule-tools .secondary').click()
      const panel = page.locator('.history-sheet')
      const latest = panel.locator('.version-entry').first()
      await latest.locator('summary').first().click()
      await latest.locator('.evidence .matched').waitFor()
      await aligned(page)
      await page.keyboard.press('Escape')
      await groups.first().click()
      const rows = page.locator('.parameter-row[data-field]')
      assert.deepEqual(await rows.locator('small').evaluateAll(items=>items.map(item=>Number(item.innerText.match(/\d+/)[0]))),
        [20,64,8,1024,4096])
      assert.deepEqual(await rows.locator('b').evaluateAll(items=>items.map(item=>parseInt(item.innerText))),
        Object.values(snapshot.limits.current.values))
      await page.locator('.rule-tools .secondary').click()
      await panel.locator('[name=version]').fill('1')
      await panel.locator('form button').click()
      await latest.locator('h3').filter({ hasText: 'v1' }).waitFor()
      await latest.locator('summary').click()
      await latest.locator('pre').waitFor()
      await page.keyboard.press('Escape')
      await nav.locator('a[href*="tab=votes"]').click()
      if (pin.root.charter.committee.some((key) => /^0x0+$/.test(key))) {
        await page.getByText('委员会尚未组建', { exact: false }).waitFor()
        assert.equal(await page.locator('a[href*="action=voteStage"]').count(), 0)
      }
      await page.locator('[name=token]').fill('1')
      await page.locator('form:has([name=token]) button').click()
      await page
        .locator('.evidence code')
        .filter({ hasText: 'Governance.Voter' })
        .waitFor({ state: 'attached' })
      await aligned(page)
      await page.locator('[name=who]').fill(address.toSS58(snapshot.governance.offices[0].holder))
      await page.locator('form:has([name=who]) button').click()
      await page
        .locator('.evidence code')
        .filter({ hasText: 'Stake.Position' })
        .waitFor({ state: 'attached' })
      await nav.locator('a[href*="tab=workshop"]').click()
      await page.locator('.evidence summary').filter({ hasText: 'Succession.State' }).click()
      await page.getByText('workshop:Succession.State', { exact: true }).waitFor()
      await nav.locator('a[href*="tab=motions"]').click()
    }
    if (index === 1) {
      await page.locator('.parcel-map').waitFor()
      await page.locator('.origins button').nth(2).click()
      await page.locator('.parcel-map').waitFor()
      assert.ok(page.url().includes('x='))
      const order = page.locator('a.record').first()
      if (await order.count()) {
        await order.click()
        await page.locator('article:has([name=payer]) dl').first().waitFor()
        assert.equal(await title.innerText(), '项目财务')
      }
    }
    if (index === 2) {
      await page.waitForURL((u) => !u.hash.includes('payer='))
      await page.locator('.subnav a[href*="tab=settlement"]').click()
      await page.locator('.order-query').waitFor()
      await aligned(page)
      await page.locator('[name=payer][value=""]').waitFor()
      await page.locator('[name=payer]').fill(pin.control?.creator ?? pin.root.project)
      await page.locator('[name=nonce]').fill('1')
      await page.locator('form:has([name=payer]) button').click()
      const orderPanel = page.locator('article:has([name=payer])')
      await orderPanel.locator('dl').first().or(orderPanel.getByText('暂无记录')).first().waitFor()
      const evidence = page.locator('dl a[href*="end="]').first()
      if (await evidence.count()) {
        await evidence.click()
        await page.locator('article:has([name=end]) .record').first().waitFor()
      } else {
        await page.locator('.subnav a[href*="tab=proxy"]').click()
        await page.locator('form:has([name=end]) button').click()
        await page.waitForURL((u) => u.hash.includes('end='))
      }
    }
    if (managed && (index === 3 || index === 4)) {
      const history = page
        .locator('.dashboard article')
        .filter({
          has: page.getByRole('heading', {
            level: 2,
            name: index === 3 ? '治理提案' : '交接记录',
            exact: true,
          }),
        })
        .last()
      await history
        .locator('a.record')
        .first()
        .or(history.getByText(index === 3 ? '尚无治理提案' : '暂无记录'))
        .first()
        .waitFor()
      if (index === 3 && (await history.locator('a.record').count())) {
        await history.getByText('核对原文').click()
        assert.match(await history.locator('details[open] code').first().innerText(), /^0x4d4157/)
      }
    }
  }
  await tabs.nth(4).click()
  await page.reload()
  await page.locator('.chain-trigger[data-state-kind=live]').waitFor()
  assert.ok(
    await page.evaluate(
      () => !performance.getEntriesByType('resource').some((r) => r.name.includes('/charts-')),
    ),
  )
  assert.equal(await world.getAttribute('data-world'), first)
  await aligned(page)
  await page.setViewportSize({ width: 375, height: 812 })
  for (const locale of ['en', 'zh-Hant', 'ko', 'ja', 'zh-Hans']) {
    await page.locator('.language select').selectOption(locale)
    for (let i = 0; i < 6; i++) {
      await tabs.nth(i).click()
      await page.waitForFunction(
        (i) => document.querySelectorAll('.council-tabs a')[i]?.hasAttribute('aria-current'),
        i,
      )
      await world.waitFor()
      if (i === 0) {
        await page.locator('.origin-plot svg').waitFor()
        const sample = page.locator('[data-program="message"]')
        await sample.locator('summary').click()
        await sample.locator('.id-value').last().click()
        for (const width of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
          await page.waitForFunction(
            () =>
              Math.abs(
                document.querySelector('.origin-plot svg').clientWidth -
                  document.querySelector('.origin-plot').clientWidth,
              ) < 2,
          )
          const dims = await page.evaluate(() => ({
            columns: getComputedStyle(document.querySelector('.program-grid')).gridTemplateColumns.split(' ').length,
            bottom: document.querySelector('.origin-plot').getBoundingClientRect().bottom,
            summary: document.querySelector('.schedule').getBoundingClientRect().bottom,
            overflow: [
              ...document.querySelectorAll(
                '.bar,.overview-grid article,.indicators,.station,.chain-trigger,.program-card,.program-id,.program-title,.program-actions',
              ),
            ]
              .filter((x) => x.scrollWidth > x.clientWidth + 2)
              .map((x) => x.className),
          }))
          assert.deepEqual(dims.overflow, [], locale + ' ' + width)
          assert.equal(dims.columns, width < 768 ? 1 : width < 1440 ? 2 : 3)
          if (width === 390) assert.ok(dims.bottom <= 844, locale + ' ' + dims.bottom)
          if (width === 1440) {
            assert.ok(dims.summary <= 900, locale + ' ' + dims.summary)
            assert.ok(
              await page
                .locator('.council-tabs')
                .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
              locale + ' nav',
            )
          }
          if (width === 320 || width === 1440) {
            const trigger = page.locator('.wallet')
            await trigger.click()
            const panel = page.locator('.wallet-menu')
            await panel.waitFor()
            assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
            await page.keyboard.press('Escape')
            await page.locator('.wallet:focus').waitFor()
          }
          if (width === 320) {
            await world.click()
            await menu.locator('summary').click()
            await menu.locator('details .id-value').first().click()
            assert.ok(await menu.evaluate((x) => x.scrollWidth <= x.clientWidth + 1))
            await page.keyboard.press('Escape')
          }
        }
        await page.setViewportSize({ width: 375, height: 812 })
      }
      if (i === 1) await page.locator('.parcel-map').waitFor()
      if (i === 4) {
        const holder = page.locator('.office-grid .id-value').first()
        const account = snapshot.governance.offices[0].holder
        assert.equal(await holder.innerText(), address.shorten(account))
        await holder.focus()
        await page.keyboard.press('Enter')
        assert.equal(await holder.getAttribute('aria-expanded'), 'true')
        assert.ok((await holder.innerText()).startsWith(address.toSS58(account)))
        assert.equal(await holder.locator('.account-hex').innerText(), 'Hex · ' + account)
      }
      if (i === 3) {
        const summary = await page.locator('.stage-summary').boundingBox()
        assert.ok(summary.y + summary.height < 812)
        await page.locator('.subnav a[href*="tab=rules"]').click()
        await page.locator('.group-picks').waitFor()
        for (const width of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
          const dims = await page.evaluate(() => ({
            bottom: document.querySelector('.group-picks').getBoundingClientRect().bottom,
            overflow: document.documentElement.scrollWidth - innerWidth,
          }))
          assert.ok(dims.overflow <= 0, locale + ' ' + width + ' overflow ' + dims.overflow)
          if (width === 390 || width === 1440)
            assert.ok(
              dims.bottom <= (width === 390 ? 844 : 900),
              locale + ' ' + width + ' ' + dims.bottom,
            )
        }
        await page.setViewportSize({ width: 375, height: 812 })
        await page.locator('.rule-tools .secondary').click()
        await page.locator('.history-sheet .version-entry summary').first().click()
        await page.locator('.history-sheet pre').first().waitFor()
        await aligned(page)
        await page.keyboard.press('Escape')
      }
      await aligned(page)
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [
              ...document.querySelectorAll(
                '.dashboard article,.dashboard form,.dashboard .commands,.dashboard dl',
              ),
            ].every((x) => x.scrollWidth <= x.clientWidth + 2),
        ),
        locale + ' ' + i,
      )
    }
  }
  await page.goto(base + '?tx=invalid&block=untrusted')
  await page.locator('.dashboard article [role=alert]').first().waitFor()
  await page.goto(base + '?at=invalid')
  await page.locator('[role=alert]').waitFor()
  assert.equal(await stats.count(), 0)
  for (const search of ['world=unknown', 'world=', 'world=' + first + '&world=unknown']) {
    await page.goto(base + '?' + search)
    await page.locator('[role=alert]').waitFor()
    assert.equal(await stats.count(), 0)
    assert.ok(await page.locator('.wallet').isDisabled())
  }
  disconnected = true
  await page.goto(base)
  await page.reload()
  await page.locator('[role=alert]').waitFor({ timeout: 24000 })
  assert.equal(await page.locator('.project-loading').count(), 0)
  await world.click()
  await menu.locator('.chain-actions button:enabled').waitFor({ timeout: 18000 })
  disconnected = false
  await menu.locator('.chain-actions button:enabled').click()
  await page.keyboard.press('Escape')
  await stats.first().waitFor()
  assert.deepEqual(errors, [])
  assert.deepEqual(errors, [])
  await page.route('**/charts-*.js', (route) => route.abort())
  await page.reload()
  await page.locator('.origin-list button').first().waitFor()
  assert.equal(await page.locator('.origin-list button').count(), snapshot.origins.length)
  assert.ok(!readdirSync('dist/assets').some((name) => name.startsWith('charts-')))
  assert.ok(!existsSync('dist/council.browser.mjs'))
  for (const file of readdirSync('dist/assets').filter((name) => name.endsWith('.js'))) {
    const source = readFileSync('dist/assets/' + file, 'utf8')
    for (const secret of ['injectedWeb3', 'ws://127.0.0.1', pin.block, pin.root.origin])
      assert(!source.includes(secret))
  }
  console.log(
    'PASS pinned block, six sections, land, orders, governance, local DEV ABI 45, five locales, offline and reconnect',
  )
} catch (e) {
  console.log(page?.url(), await page?.locator('body').innerText())
  throw e
} finally {
  await browser.close()
}
