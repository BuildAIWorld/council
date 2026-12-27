import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { verifyDuties } from './duties.mjs'
import { verifyLoading } from './loading.mjs'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
let server
try {
  server = await preview({ base: '/council/', preview: { host: '127.0.0.1', port: 0 } })
  const url = server.resolvedUrls.local[0]
  for (const width of [1440, 375]) {
    const page = await browser.newPage({
      locale: 'zh-CN',
      hasTouch: width === 375,
      reducedMotion: 'no-preference',
      viewport: { width, height: 900 },
    })
    const errors = []
    const posters = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (request) => {
      if (!request.url().startsWith(url)) errors.push(request.url())
      if (request.url().includes('.webp')) posters.push(request.url())
    })
    async function verify(title) {
      await page.getByRole('heading', { name: title, exact: true }).waitFor({ timeout: 4000 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.goto(url)
    const flight = page.locator('.hero[data-entry="approach"]')
    await flight.waitFor()
    assert.ok(await flight.locator('.invitation').evaluate(el => el.inert))
    assert.ok(await flight.locator('.portal').first().isHidden())
    await page.locator('[data-scene="active"]').waitFor({ timeout: 15000 })
    assert.deepEqual(posters, [], 'normal 3D entry should not fetch a poster')
    if (width === 375) {
      await page.locator('.motion').tap()
      await page.locator('[data-entry="ready"]').waitFor({ timeout: 1000 })
      await page.locator('.motion').tap()
    } else {
      await page.locator('[data-entry="arrive"]').waitFor({ timeout: 7000 })
      assert.equal(await page.locator('.forum').evaluate(el => getComputedStyle(el).animationName), 'deal')
      assert.equal(await page.locator('.caption').evaluate(el => getComputedStyle(el).animationName), 'welcome')
      await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)))
    }
    await verify('我们的世界议事厅')
    const game = page.getByRole('link', { name: '进入 My AI World 玩游戏' })
    assert.equal(await game.getAttribute('target'), '_blank')
    assert.equal(await game.getAttribute('rel'), 'noopener noreferrer')
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).overscrollBehaviorY), 'none')
    assert.equal(await page.locator('header nav, footer').count(), 0)
    await page.getByRole('button', { name: '钱包' }).click()
    await page.getByText(/钱包连接尚未开放/).waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#wallet-status').waitFor({ state: 'hidden' })
    if (process.env.COUNCIL_SCREENSHOT) {
      await page.screenshot({ path: 'dist/home-' + width + '.png', fullPage: true })
    }
    const canvas = page.locator('[data-scene="active"] canvas')
    await canvas.waitFor({ timeout: 15000 })
    const box = await canvas.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height * 0.39
    if (width === 1440) {
      const island = game.locator('.game-emblem')
      assert.ok(await island.evaluate((img) => img.alt === '' && img.naturalWidth > 0))
      const faceY = () => game.evaluate((el) => new DOMMatrix(getComputedStyle(el, '::after').transform).f)
      await game.hover()
      await game.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))
      assert.ok(await faceY() < 0, 'game button lifts on hover')
      await page.mouse.down()
      await game.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))
      assert.ok(await faceY() > 0, 'game button depresses on press')
      await page.mouse.move(x, y)
      await page.mouse.up()
      for (const key of ['forum', 'project']) {
        const card = page.locator('.' + key)
        const initial = await card.boundingBox()
        // Keep the pointer near the lower edge, where lifting can otherwise undo :hover.
        await page.mouse.move(initial.x + initial.width * 0.5, initial.y + initial.height * 0.95)
        await page.waitForFunction(
          (name) => {
            const icon = document.querySelector('.' + name + ' .arcana')
            return new DOMMatrix(getComputedStyle(icon).transform).a > 1.05
          },
          key,
          { timeout: 3000 },
        )
        await card.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))
        assert.ok(await card.evaluate((el) => el.matches(':hover')))
        assert.ok((await card.boundingBox()).y < initial.y, key + ' should lift on hover')
      }
    }
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 5, { steps: 4 })
    assert.equal(await canvas.evaluate((el) => el.style.cursor), 'grabbing')
    await page.mouse.move(x - 8, y + 220, { steps: 5 })
    assert.equal(await canvas.evaluate((el) => el.style.cursor), 'grabbing')
    await page.mouse.up()
    await page.mouse.wheel(0, 450)
    await page.mouse.wheel(0, -450)
    assert.equal(await page.evaluate(() => window.scrollY), 0)
    if (width === 375) {
      const client = await page.context().newCDPSession(page)
      const touch = (type, touchPoints) =>
        client.send('Input.dispatchTouchEvent', { type, touchPoints })
      await touch('touchStart', [{ x, y }])
      await touch('touchMove', [{ x: x + 10, y: y - 80 }])
      assert.equal(await canvas.evaluate((el) => el.style.cursor), 'grabbing')
      await touch('touchCancel', [])
      assert.equal(await canvas.evaluate((el) => el.style.cursor), '')
      await touch('touchStart', [{ x: 28, y }])
      await touch('touchMove', [{ x: 28, y: y + 130 }])
      await touch('touchEnd', [])
      assert.equal(await page.evaluate(() => window.scrollY), 0)
      await client.detach()
    }
    await page.getByRole('button', { name: '暂停场景动画' }).click()
    // A canvas screenshot includes the overlaid links. Finish their hover transitions first.
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)))
    const frozen = await canvas.screenshot()
    assert.ok(frozen.equals(await canvas.screenshot()), 'paused scene must stay still')
    await page.getByRole('button', { name: '播放场景动画' }).click()
    await page.waitForFunction(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
        ),
    )
    assert.ok(!frozen.equals(await canvas.screenshot()), 'scene must animate after resuming')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: '播放场景动画' }).waitFor()
    await page.reload()
    await page.locator('[data-scene="poster"]').waitFor()
    const entry = page.getByRole('link', { name: '进入公众议事厅' })
    if (width === 375) await entry.tap()
    else {
      await page.locator('.motion').focus()
      await page.keyboard.press('Tab')
      assert.ok(await game.evaluate((el) => el.matches(':focus-visible')))
      assert.equal(await game.evaluate((el) => getComputedStyle(el, '::after').transform), 'none')
      await page.keyboard.press('Tab')
      assert.ok(await entry.evaluate((el) => el.matches(':focus-visible')))
      assert.equal(await entry.evaluate((el) => getComputedStyle(el).transform), 'none')
      await page.keyboard.press('Enter')
    }
    await verify('社区建议')
    await page.getByRole('link', { name: '项目议事厅' }).click()
    await verify('世界概览')
    const tabs = page.locator('.council-tabs a')
    assert.equal(await tabs.count(), 6)
    assert.equal(await page.locator('a[href="#/forum"]').count(), 0)
    for (const [index, name] of ['世界概览', '居民与土地', '项目财务', '提案与规则', '岗位与交接', '公开回应'].entries()) {
      await tabs.nth(index).click()
      await verify(name)
      assert.equal(await tabs.nth(index).getAttribute('aria-current'), 'page')
    }
    await page.locator('.entry button').nth(1).press('Enter')
    await page.reload()
    await verify('公开回应')
    assert.ok(await page.locator('#topic-1').isVisible())
    await page.waitForFunction(() => {
      const active = document.querySelector('.council-tabs [aria-current]').getBoundingClientRect()
      return active.left >= 0 && active.right <= innerWidth
    })
    await page.locator('.crosslinks a').first().click()
    await verify('提案与规则')
    await page.goBack()
    await verify('公开回应')
    await page.goForward()
    await verify('提案与规则')
    await page.locator('.brand').click()
    await page.locator('.project').click()
    await verify('世界概览')
    await tabs.nth(2).click()
    await page.reload()
    await verify('项目财务')
    const picker = page.getByRole('combobox')
    const finance = page.url()
    await page.locator('.brand').focus()
    await page.keyboard.press('Tab')
    assert.ok(await tabs.first().evaluate(el => el === document.activeElement))
    await tabs.last().focus()
    await page.keyboard.press('Tab')
    assert.ok(await picker.evaluate((el) => el === document.activeElement))
    for (const [locale, flag, section, title] of [
      ['zh-Hant', '🇹🇼', '專案財務', '我們的世界議事廳'],
      ['ja', '🇯🇵', 'プロジェクト財務', '私たちの世界議事堂'],
      ['ko', '🇰🇷', '프로젝트 재정', '우리의 세계 의회'],
      ['zh-Hans', '🇨🇳', '项目财务', '我们的世界议事厅'],
      ['en', '🇺🇸', 'Project finances', 'Our World Council'],
    ]) {
      await picker.selectOption(locale)
      await verify(section)
      await page.waitForFunction((lang) => document.documentElement.lang === lang, locale)
      assert.equal(await page.title(), title + ' · My AI World')
      assert.equal(page.url(), finance)
      assert.equal(await page.locator('.language span').first().innerText(), flag)
    }
    await page.reload()
    await verify('Project finances')
    assert.equal(await picker.inputValue(), 'en')
    await picker.selectOption('auto')
    await verify('项目财务')
    assert.equal(await page.evaluate(() => localStorage.getItem('myaiworld.language')), null)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'languages', { value: ['ja-JP'] })
      window.dispatchEvent(new Event('languagechange'))
    })
    await verify('プロジェクト財務')
    await page.goto(url + '#/forum')
    await page.reload()
    await verify('公众议事厅')
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked')
        },
      })
    })
    await page.reload()
    await verify('公众议事厅')
    await picker.selectOption('ko')
    await verify('공개 토론장')
    assert.deepEqual(errors, [])
    console.log(width, url, 'navigation and refresh passed')
    await page.locator('.brand').click()
    await verify('우리의 세계 의회')
    assert.equal(await page.locator('.hero').getAttribute('data-entry'), 'ready')
    await page.close()
  }
  const layout = await browser.newPage({ reducedMotion: 'reduce' })
  await layout.goto(url)
  for (const language of ['zh-Hans', 'zh-Hant', 'en', 'ja', 'ko']) {
    await layout.getByRole('combobox').selectOption(language)
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1280, 720],
      [800, 600],
      [768, 1024],
      [390, 844],
      [375, 667],
      [320, 568],
      [844, 390],
      [568, 320],
    ]) {
      await layout.setViewportSize({ width, height })
      await layout.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done(true))),
          ),
      )
      const poster = await layout.locator('.panorama img').evaluate(async (img) => {
        await Promise.all([
          img.decode(),
          document.fonts.ready,
          ...Array.from(document.querySelectorAll('.portal img'), (icon) => icon.decode()),
        ])
        return img.naturalWidth
      })
      const ratio = width / height
      assert.equal(poster, ratio <= 0.6 ? 720 : ratio <= 1.2 ? 936 : ratio >= 2 ? 1600 : 1440)
      const cards = await layout.locator('.arcana:visible').count()
      const compact = height <= 568
      assert.equal(cards, compact ? 0 : 2, language + ' ' + width + 'x' + height)
      assert.equal(await layout.locator('.portal svg:visible').count(), compact ? 2 : 0)
      const fitted = await layout.evaluate(() => {
        const bounds = (selector) => document.querySelector(selector).getBoundingClientRect()
        const canvas = bounds('.panorama canvas')
        const pause = bounds('.motion')
        const game = bounds('.play-game')
        const island = bounds('.game-emblem')
        const text = bounds('.play-game span')
        const separate = (a, b) => a.right <= b.left || b.right <= a.left || a.top >= b.bottom || a.bottom <= b.top
        return (
          document.documentElement.scrollWidth === innerWidth &&
          document.documentElement.scrollHeight === innerHeight &&
          game.height >= 44 && game.bottom <= innerHeight && separate(game, pause) &&
          island.width > 0 && island.left >= 0 && island.bottom <= innerHeight &&
          island.right <= text.left && text.right <= game.right && separate(island, pause) &&
          canvas.width === innerWidth &&
          canvas.height === innerHeight &&
          bounds('.forum').right < bounds('.project').left &&
          Array.from(document.querySelectorAll('.portal img')).every(img => img.naturalWidth > 0) &&
          bounds('.brand').right < bounds('.language').left &&
          ['.project', '.forum'].every((selector) => {
            const box = bounds(selector)
            const label = bounds(selector + ' span')
            return separate(game, box) && box.bottom <= innerHeight && (box.right < pause.left || box.bottom < pause.top)
              && box.height >= 44 && label.bottom < box.bottom && label.right < box.right
          })
        )
      })
      assert.ok(fitted, language + ' ' + width + 'x' + height)
    }
  }
  await layout.close()
  console.log('Five languages × ten viewports fit without scrolling')
  const fallback = await browser.newPage({ reducedMotion: 'no-preference' })
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args)
    }
  })
  await fallback.goto(url)
  await fallback.locator('[data-scene="fallback"]').waitFor({ timeout: 8000 })
  await fallback.locator('.project').click()
  await fallback.waitForURL('**/#/project')
  await fallback.close()
  console.log('WebGL unavailable fallback passed')
  await verifyLoading(browser, url)
  await verifyDuties(browser)
} finally {
  await server?.close()
  await browser.close()
}
