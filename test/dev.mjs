// Read-only integration against the installed SDK and its current verified deployment.
import { councilTarget, createCouncilClient } from '@myaiworld/vara/council'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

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
const snapshot = await client.snapshot().finally(() => client.close())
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
  const errors = []
  assert.equal(pin.abi, 31)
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
  await page.routeWebSocket('**', (ws) => {
    assert.equal(new URL(ws.url()).origin, rpc)
    if (disconnected) void ws.close()
    else ws.connectToServer()
  })
  await page.goto(base.split('#')[0])
  const play = page.locator('a.play-game')
  assert.equal(await play.getAttribute('href'), 'http://127.0.0.1:4177/#/vara')
  await page.goto(base)
  const title = page.locator('.dashboard h1')
  const world = page.locator('.dashline [data-world]')
  const tabs = page.locator('.council-tabs a')
  const stats = page.locator('.indicators strong')
  await stats.first().waitFor()
  assert.equal(await page.locator('.wallet').isDisabled(), !managed)
  if (managed) {
    await page.locator('.program-strip a').filter({ hasText: 'Treasury' }).click()
    await page.locator('.cx-detail h3').filter({ hasText: 'Vault.Summary' }).waitFor()
    await page.locator('.cx-detail form button').click()
    await page.locator('.cx-result').waitFor()
    await page.locator('.treasury .vault-total').waitFor()
    await page.locator('.task-actions a[href*="action=deposit"]').click()
    await page.locator('.duties').waitFor()
    assert.equal(new URLSearchParams(page.url().split('?')[1]).get('action'), 'deposit')
    await page.locator('.wallet').click()
    await page.locator('.duties').waitFor({ state: 'hidden' })
    await tabs.first().click()
    await stats.first().waitFor()
  }
  const first = await world.getAttribute('data-world')
  assert.equal(first, game.world)
  assert.equal(await world.count(), 1)
  await page.getByText('数据来源', { exact: true }).click()
  const source = page.locator('.dashboard details dl')
  for (const value of [game.registry, game.world, pin.birth, `${pin.abi} / ${pin.deployment}`, rpc])
    await source.getByText(value, { exact: true }).waitFor()
  await source.getByText('居民合约', { exact: true }).waitFor()
  await page.getByText('数据来源', { exact: true }).click()
  await page.locator('.progress-link').focus()
  await page.keyboard.press('Enter')
  await page.locator('.parcel-map').waitFor()
  await tabs.first().click()
  await stats.first().waitFor()
  const initialHash = await page.locator('.finality code').getAttribute('title')
  await page.getByText('固定快照').click()
  await page.reload()
  await stats.first().waitFor()
  assert.equal(await page.locator('.finality code').getAttribute('title'), initialHash)
  assert.equal(new URLSearchParams(page.url().split('?')[1]).get('at'), initialHash)
  assert.ok(await page.locator('.wallet').isDisabled())
  await tabs.nth(3).click()
  await page.locator('.subnav a[href*="tab=rules"]').click()
  await page.locator('.families').waitFor()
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
      const families = page.locator('.family')
      await families.first().waitFor()
      assert.equal(await families.count(), 2)
      await page.getByRole('button', { name: '费用与分配' }).click()
      await page.locator('.parameter-group').getByText('销毁比例', { exact: true }).waitFor()
      assert.equal(await page.locator('.parameter-row b').count(), 5)
      await page.locator('.rule-search input').fill('TVARA')
      assert.equal(await page.locator('.parameter-row b').count(), 5)
      if (snapshot.governance.stage === 1 && snapshot.capabilities.scheduleRules) {
        await page.locator('.parameter-row .rate').nth(4).waitFor()
        const edit = page.locator('.edit-link:not(.rate)').first()
        await edit.click()
        await page.getByRole('dialog').waitFor()
        assert.equal(await page.locator('.rule-sheet form').count(), 0)
        await page.keyboard.press('Escape')
        await page.getByRole('dialog').waitFor({ state: 'detached' })
        await page.locator('.edit-link:focus').waitFor({ timeout: 3000 })
        assert.equal(await page.locator('.rule-search input').inputValue(), 'TVARA')
      }
      await page.locator('.rule-tools .secondary').click()
      await page.getByText('三份规则记录一致').waitFor()
      const panel = page.locator('.limit-panel')
      await panel.getByText('探索与购地限额', { exact: true }).first().waitFor()
      assert.deepEqual(await panel.locator('tbody tr').first().locator('td').allTextContents(), [
        '20',
        '64',
        '8',
        '1024',
        '4096',
      ])
      assert.deepEqual(
        await panel.locator('tbody tr').nth(1).locator('td').allTextContents(),
        Object.values(snapshot.limits.current.values).map(String),
      )
      await aligned(page)
      await panel.locator('[name=limitVersion]').fill('1')
      await panel.locator('button').click()
      await panel.locator('[role=status] summary').filter({ hasText: 'v1' }).waitFor()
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
      await page.locator('[name=who]').fill(snapshot.governance.offices[0].holder)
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
  await page.locator('.finality code').waitFor()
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
      await page.locator('.finality').waitFor()
      if (i === 1) await page.locator('.parcel-map').waitFor()
      if (i === 4) {
        const holder = page.locator('.office-grid .id-value').first()
        await holder.focus()
        await page.keyboard.press('Enter')
        assert.equal(await holder.getAttribute('aria-expanded'), 'true')
        assert.match(await holder.innerText(), /^0x[a-f0-9]{64}$/)
      }
      if (i === 3) {
        const summary = await page.locator('.stage-summary').boundingBox()
        assert.ok(summary.y + summary.height < 812)
        await page.locator('.subnav a[href*="tab=rules"]').click()
        await page.locator('.families').waitFor()
        for (const width of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
          const dims = await page.evaluate(() => ({
            bottom: document.querySelector('.families').getBoundingClientRect().bottom,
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
        await page.locator('.compact-limits summary').first().click()
        await page.locator('.compact-limits dl').first().waitFor()
        assert.equal(await page.locator('.compact-limits summary').count(), 5)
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
  await page.locator('.dashline button:enabled').waitFor({ timeout: 18000 })
  disconnected = false
  await page.locator('.dashline button:enabled').click()
  await stats.first().waitFor()
  assert.deepEqual(errors, [])
  assert.ok(!existsSync('dist/council.browser.mjs'))
  for (const file of readdirSync('dist/assets').filter((name) => name.endsWith('.js'))) {
    const source = readFileSync('dist/assets/' + file, 'utf8')
    for (const secret of ['injectedWeb3', 'ws://127.0.0.1', pin.block, pin.root.origin])
      assert(!source.includes(secret))
  }
  console.log(
    'PASS pinned block, six sections, land, orders, governance, local DEV ABI 31, five locales, offline and reconnect',
  )
} catch (e) {
  console.log(page?.url(), await page?.locator('body').innerText())
  throw e
} finally {
  await browser.close()
}
