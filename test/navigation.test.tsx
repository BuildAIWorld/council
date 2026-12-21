import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { preference, resolveLocale } from '../src/i18n'
import { App } from '../src/App'

function render(path: string) {
  return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

test('home links to both public halls without a wallet', () => {
  const html = render('/')
  assert.match(html, /Our World Council/)
  assert.match(html, /My AI World Council/)
  assert.match(html, /href="\/forum"/)
  assert.match(html, /href="\/project"/)
  assert.match(html, /Enter Public Forum/)
  assert.match(html, /Enter Project Council/)
})

test('direct links describe unavailable data without inventing balances', () => {
  assert.match(render('/project?section=3'), /The receiving account/)
  assert.match(render('/forum'), /publishing channel/)
  assert.match(render('/project?section=invalid'), /Connect to a world/)
})

test('unknown routes provide a way home', () => {
  assert.match(render('/missing'), /Back to home/)
})

test('automatic language follows supported tags in browser order', () => {
  assert.equal(resolveLocale('auto', ['bad tag', 'fr', 'ko_KR', 'en']), 'ko')
  assert.equal(resolveLocale('auto', ['ja-JP', 'zh']), 'ja')
  assert.equal(resolveLocale('auto', ['de']), 'en')
  assert.equal(resolveLocale(preference('toString'), ['zh']), 'zh-Hans')
  assert.equal(resolveLocale(preference('zh-Hant'), ['en']), 'zh-Hant')
})

test('explicit Chinese scripts override region defaults', () => {
  for (const tag of ['zh-TW', 'zh-MO', 'zh-HK', 'zh-Hant-CN']) {
    assert.equal(resolveLocale('auto', [tag]), 'zh-Hant')
  }
  for (const tag of ['zh-CN', 'zh-SG', 'zh-Hans-HK']) {
    assert.equal(resolveLocale('auto', [tag]), 'zh-Hans')
  }
})

test('the game destination is explicit outside a local preview', async () => {
  const { gameAddress } = await import('../src/gameAddress')
  const host = 'council.example'
  assert.equal(gameAddress(undefined, '127.0.0.1'), 'http://127.0.0.1:5175/')
  assert.equal(gameAddress('https://play.example/map', host), 'https://play.example/map')
  for (const url of [undefined, '', '/game', 'http://127.0.0.1:5175/', 'https://a:b@play.example', 'javascript:void(0)']) {
    assert.equal(gameAddress(url, host), undefined)
  }
})

test('the public site link has no local fallback and accepts only HTTPS', async () => {
  const { publicAddress } = await import('../src/gameAddress')
  assert.equal(publicAddress('https://buildaiworld.github.io'), 'https://buildaiworld.github.io/')
  for (const url of [undefined, 'https://localhost', 'http://site.test', 'https://u:p@site.test', '//site.test'])
    assert.equal(publicAddress(url), undefined)
})
