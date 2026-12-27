import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../src/app/App'
import { messages, type Locale } from '../src/shared/i18n'
import { guideMatches } from '../src/shared/PreviewGuide'
import { topics } from '../src/shared/projectTopics'

function render(path: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('guide search matches across sections, narrows to the current section and links to the exact disclosure', () => {
  const props = { hall: 'project', t: messages.en, locale: 'en', section: 0 } as const
  const query = '  ＦＩＮＡＮＣＥＳ   pending  '
  assert.deepEqual(guideMatches(props, '   ', false), [])
  const [result] = guideMatches(props, query, false)
  assert.equal(result?.to, '/project?section=3&item=1')
  assert.match(render(result.to), /aria-expanded="true" aria-controls="topic-1"/)
  assert.deepEqual(guideMatches(props, query, true), [])
  assert.deepEqual(guideMatches(props, 'unknown-search-phrase', false), [])
})

test('each localized forum topic points to its stage and matching project evidence', () => {
  for (const locale of Object.keys(messages) as Locale[]) {
    const props = { hall: 'forum', t: messages[locale], locale, section: 0 } as const
    topics[locale][5].forEach(([title], index) => {
      const match = guideMatches(props, title, false).find((result) => result.title === title)
      assert.equal(match?.to, `/forum?section=${index}`)
      const html = render(match.to)
      assert.ok(html.includes(messages.en.forum.sections[index]![1]))
      assert.ok(html.includes(`href="/project?section=5&amp;item=${index}"`))
    })
  }
  const forum = { hall: 'forum', t: messages.en, locale: 'en', section: 0 } as const
  assert.equal(guideMatches(forum, 'signature alone', true)[0]?.to, '/forum?section=0')
  assert.match(render('/forum?section=bad'), /publishing channel/)
})
