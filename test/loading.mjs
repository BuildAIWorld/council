import assert from 'node:assert/strict'

async function zoomInputs(page) {
  return page.evaluate(() => {
    const settings = { bubbles: true, cancelable: true }
    const blocked = (event) => !document.body.dispatchEvent(event)
    return {
      viewport: document.querySelector('meta[name="viewport"]').content.includes('user-scalable=no'),
      pinch: blocked(new Event('gesturestart', settings)),
      doubleTap: blocked(new MouseEvent('dblclick', settings)),
      wheel: blocked(new WheelEvent('wheel', { ...settings, ctrlKey: true, deltaY: 40 })),
      keys: ['+', '-', '0'].every((key) =>
        blocked(new KeyboardEvent('keydown', { ...settings, metaKey: true, key })),
      ),
      other: blocked(new KeyboardEvent('keydown', { ...settings, ctrlKey: true, key: 'f' })),
    }
  })
}

export async function verifyLoading(browser, url) {
  const boot = await browser.newPage({ locale: 'zh-CN' })
  await boot.clock.install()
  await boot.route('**/index-*.js', route => route.abort())
  await boot.goto(url)
  await boot.locator('.boot .beacon img').evaluate(img => img.decode())
  await boot.clock.fastForward(8100)
  await boot.getByRole('button', { name: '重新加载' }).waitFor()
  await boot.unroute('**/index-*.js')
  await boot.locator('.boot-retry').click()
  await boot.locator('.brand').waitFor()
  await boot.close()

  for (const mode of ['skip', 'timeout', 'failed']) {
    const page = await browser.newPage({ locale: 'zh-CN', reducedMotion: 'no-preference' })
    let resume
    const gate = new Promise(resolve => { resume = resolve })
    await page.route('**/stage-*.js', async route => {
      await gate
      if (mode === 'failed') await route.abort()
      else await route.continue()
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByText('正在载入世界').waitFor()
    assert.equal(await page.locator('.panorama picture').count(), 0)
    await page.getByRole('combobox').selectOption('en')
    await page.getByText('Loading the world').waitFor()
    await page.locator('.wallet').click()
    await page.locator('#wallet-status').waitFor()
    await page.locator('.wallet').click()
    if (mode === 'skip') await page.getByRole('button', { name: 'Skip intro' }).click()
    if (mode === 'failed') resume()
    await page.locator('[data-entry="ready"]').waitFor({ timeout: mode === 'timeout' ? 4500 : 1800 })
    await page.getByRole('link', { name: 'Enter Public Forum' }).waitFor()
    await page.locator('.panorama picture img').evaluate(img => img.decode())
    resume()
    await page.locator(mode === 'failed' ? '[data-scene="fallback"]' : '[data-scene="active"]').waitFor()
    assert.equal(await page.locator('.hero').getAttribute('data-entry'), 'ready')
    if (mode === 'skip') {
      assert.deepEqual(await zoomInputs(page), {
        viewport: true, pinch: true, doubleTap: true, wheel: true, keys: true, other: false,
      })
      for (const selector of ['.forum', '.project']) {
        await page.locator(selector).click()
        await page.locator(selector === '.project' ? '.entries' : '.forum-evidence').waitFor()
        assert.deepEqual(await zoomInputs(page), {
          viewport: false, pinch: false, doubleTap: false, wheel: false, keys: false, other: false,
        })
        await page.locator('.brand').click()
        await page.locator('[data-entry="ready"]').waitFor()
      }
    }
    await page.close()
  }
  console.log('Boot retry, scene skip, timeout, failure, late completion and home-only zoom passed')
}
