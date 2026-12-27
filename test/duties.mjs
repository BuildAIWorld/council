import assert from 'node:assert/strict'
import { build } from 'vite'

// Serve a memory-only test entry. Requests never leave Playwright.
export async function verifyDuties(browser) {
  const { output } = await build({
    logLevel: 'error',
    build: { write: false, rolldownOptions: { input: 'test/duties.fixture.tsx' } },
  })
  const entry = output.find((row) => row.isEntry).fileName
  const styles = output
    .filter((row) => row.fileName.endsWith('.css'))
    .map((row) => '<link rel="stylesheet" href="/' + row.fileName + '">')
    .join('')
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => { document.body.dataset.copied = value } },
    })
  })
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.hostname !== 'council.test') return route.abort()
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><meta charset="utf-8">' +
          styles +
          '<div id="root"></div><script type="module" src="/' +
          entry +
          '"></script>',
      })
    const asset = output.find((row) => '/' + row.fileName === url.pathname)
    if (!asset) return route.abort()
    return route.fulfill({
      contentType: asset.code ? 'text/javascript' : 'text/css',
      body: asset.code ?? asset.source,
    })
  })
  const go = async (query = '') => {
    await page.goto('http://council.test/' + query)
    await page.locator('.dashboard').waitFor()
  }
  const press = (name) => page.getByRole('button', { name, exact: true }).click()
  const login = async () => {
    assert.equal(await page.locator('.duties form').count(), 0)
    await press('Open wallet')
    await press('Connect wallet · Test')
    await press('Verify address')
  }
  const value = page.locator('.duties input[name="value"]')
  const target = page.locator('.duties input[name="target"]')
  const sign = page.locator('.sign')
  const prepare = () => page.locator('.duties button[type="submit"]').click()
  const hidden = () => sign.waitFor({ state: 'detached' })
  const fits = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const alert = page.locator('.duties [role="alert"]')
  try {
    const wallet = page.locator('.wallet')
    const menu = page.locator('.wallet-menu')
    const address = menu.locator('select')
    await go('?section=2&tab=rules')
    await wallet.click()
    await press('Connect wallet · Test')
    await menu.locator('.wallet-roles h3').filter({ hasText: 'G1' }).waitFor()
    const vara = 'kGfZJkDUHHncRyq3XgSDGMo46fxfjugtiaAjWBwdA75XF4pRM'
    const injected = '5C62Ck4UrFPiBtoCmeSrgF7x9yv9mn38446dhCpsi2mLHiFT'
    assert.equal(await address.inputValue(), injected)
    assert.equal(await address.locator('option:checked').innerText(), 'kGfZJk…F4pRM')
    const identity = menu.locator('.wallet-identity')
    assert.equal(await identity.locator('.id-value').innerText(), vara)
    await identity.locator('.id-value').click()
    assert.equal(await identity.locator('.account-hex').innerText(), 'Hex · 0x' + '01'.repeat(32))
    await press('Copy Vara address')
    assert.equal(await page.locator('body').getAttribute('data-copied'), vara)
    await menu.locator('summary').first().click()
    await menu.getByText('Schedule limits', { exact: true }).waitFor()
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      assert.ok(await menu.evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await address.selectOption({ index: 1 })
    assert.doesNotMatch(await menu.innerText(), /G1|Schedule limits/)
    await address.selectOption({ index: 2 })
    await menu.getByText(/Address pending/).waitFor()
    assert.doesNotMatch(await menu.innerText(), /No active office/)
    assert.equal(await page.locator('body').getAttribute('data-attempts'), null)
    await address.selectOption({ index: 0 })
    await press('Verify address')
    await menu.getByText(/Verified until/).waitFor()
    assert.equal(await page.locator('body').getAttribute('data-injected'), injected)
    assert.equal(await identity.locator('.public-id').count(), 1)
    await address.selectOption({ index: 1 })
    assert.equal(await wallet.getAttribute('data-verified'), 'false')
    await press('Disconnect')
    await press('Close')
    await go('?section=2&tab=rules&rejectLogin')
    await wallet.click()
    await press('Connect wallet · Test')
    await press('Verify address')
    await menu.locator('[role=alert]').waitFor()
    await menu.locator('.wallet-roles h3').filter({ hasText: 'G1' }).waitFor()
    assert.equal(await wallet.getAttribute('data-verified'), 'false')
    await go('?section=2&tab=rules&lateLogin')
    await wallet.click()
    await press('Connect wallet · Test')
    await press('Verify address')
    await menu.getByText('No active office').waitFor()
    assert.equal(await wallet.getAttribute('data-verified'), 'false')
    await go('?section=2&tab=rules&brief')
    await wallet.click()
    await press('Connect wallet · Test')
    await press('Verify address')
    await menu.getByText(/Verified until/).waitFor()
    await menu.getByText('Connect wallet · Test').waitFor()
    await go()
    await login()
    assert.equal(await target.inputValue(), '')
    assert.equal(await value.inputValue(), '')
    await target.fill('0x' + 'cd'.repeat(32))
    await value.fill('1.5')
    await prepare()
    await sign.waitFor()
    await fits()
    await value.fill('2')
    await hidden()
    await prepare()
    await sign.click()
    await alert.filter({ hasText: 'CANCELLED' }).waitFor()
    assert.equal(await value.inputValue(), '2')
    await press('Delay')
    await prepare()
    await press('New epoch')
    await press('Release')
    await alert.filter({ hasText: 'Preview again' }).waitFor()
    await hidden()
    await prepare()
    await sign.waitFor()
    await press('Toggle owner')
    await hidden()
    await press('Toggle owner')
    await value.waitFor()
    assert.equal(await sign.count(), 0)
    await value.fill('1')
    await target.fill('payee')
    for (const [mode, message] of [
      ['timeout', 'UNKNOWN_RESULT'],
      ['pending', 'Unverified outcome'],
      ['partial', 'Awaiting cosigners'],
      ['confirmed', 'On-chain result verified'],
    ]) {
      await press(mode)
      await prepare()
      await sign.click()
      await page.locator('.duties').getByText(message, { exact: false }).first().waitFor()
      await hidden()
    }
    await press('Check count')
    await page.locator('[data-count="5"]').waitFor()
    await prepare()
    await sign.waitFor()
    await press('Expire')
    await hidden()
    await press('New account')
    await press('Open wallet')
    await press('Verify address')
    await alert.filter({ hasText: 'unavailable' }).waitFor()
    assert.equal(await value.count(), 0)
    await go('?section=2&status=pending')
    const row = page.locator('[data-row="14"]')
    await row.click()
    await page.locator('.record-details h3').filter({ hasText: '#14' }).waitFor()
    await page.locator('.record-split .commands a').first().click()
    await page.locator('[data-row="14"]:focus').waitFor()
    assert.equal(await page.locator('.record-search select').inputValue(), 'pending')
    await page.locator('.record-search input').fill('7')
    await page.locator('.record-search button').click()
    await page.locator('.record-details h3').filter({ hasText: '#7' }).waitFor()
    await fits()
    await page.locator('a[href*="action=voteMotion"]').click()
    await login()
    assert.equal(await page.locator('.duties [name="id"]').inputValue(), '7')
    await go('?section=1&action=appoint&role=2&duties=1')
    await login()
    await alert.filter({ hasText: 'unavailable' }).waitFor()
    assert.equal(await target.count(), 0)
    await go('?section=2&tab=rules&hash=unsafe&start=42')
    await page.locator('.group-picks button').nth(1).click()
    await page.locator('.edit-link:not(.rate)').first().click()
    const sheet = page.getByRole('dialog')
    await press('Open wallet')
    assert.equal(await sheet.count(), 1)
    await press('Connect wallet · Test')
    await press('Verify address')
    const price = sheet.locator('[name=explore]')
    await price.waitFor()
    assert.equal(await sheet.locator('[name=hash]').inputValue(), '')
    assert.equal(await sheet.locator('[name=start]').inputValue(), '')
    assert.equal(await sheet.locator('[name=buy]').count(), 0)
    assert.ok(await sheet.locator('[type=submit]').isDisabled())
    await price.fill('0.020')
    await sheet.locator('[name=start]').fill('200')
    await sheet.locator('[name=hash]').fill('0x' + 'cd'.repeat(32))
    await sheet.locator('.more-fields select').selectOption('exploreBurn')
    await sheet.locator('[name=exploreBurn]').fill('0.01')
    await sheet.locator('[type=submit]').click()
    await sign.waitFor()
    await sheet.getByText('0.01 → 0.020').waitFor()
    await sheet.getByText('100 → 0.01').waitFor()
    await sheet.locator('summary').filter({ hasText: 'Unchanged · 13' }).waitFor()
    await fits()
    await press('Back to editing')
    assert.equal(await price.inputValue(), '0.020')
    await sheet.locator('[type=submit]').click()
    await sign.click()
    await sheet.locator('[role=alert]').filter({ hasText: 'CANCELLED' }).waitFor()
    assert.equal(await price.inputValue(), '0.020')
    page.once('dialog', (d) => d.accept())
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'detached' })
    await press('timeout')
    await page.locator('.group-picks button').first().click()
    await page.locator('.edit-link').first().click()
    await sheet.locator('[name=survey]').fill('3')
    await sheet.locator('[type=submit]').click()
    await sign.waitFor()
    await sheet.getByText('1 → 3').waitFor()
    await sign.click()
    await sheet.locator('[role=alert]').filter({ hasText: 'UNKNOWN_RESULT' }).waitFor()
    assert.equal(await sheet.locator('form').count(), 0)
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
    console.log(
      'Mock wallet, stale previews, interrupted submission, receipts and record navigation passed',
    )
  } finally {
    await page.close()
  }
}
