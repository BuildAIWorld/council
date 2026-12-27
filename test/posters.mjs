// Explicit maintenance task. Capture the actual renderer, without the DOM controls.
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
let server
try {
  server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  await server.listen()
  const page = await browser.newPage({ reducedMotion: 'reduce', deviceScaleFactor: 1 })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  const shots = await page.evaluate(async () => {
    const { createStage } = await import('/src/home/stage.ts')
    const canvas = document.createElement('canvas')
    document.body.append(canvas)
    const stage = createStage(canvas)
    const shots = {}
    for (const [name, w, h] of [
      ['scene', 1440, 900],
      ['portrait', 720, 1500],
      ['tablet', 936, 1080],
      ['wide', 1600, 720],
    ]) {
      canvas.style.cssText = 'transition:none!important;width:' + w + 'px;height:' + h + 'px'
      stage.resize()
      if (canvas.width !== w || canvas.height !== h)
        throw Error(name + ' poster has wrong dimensions')
      stage.render(0)
      shots[name] = canvas.toDataURL('image/webp', 0.91).split(',')[1]
    }
    stage.dispose()
    return shots
  })
  if (errors.length) throw Error(errors.join('\n'))
  for (const [name, data] of Object.entries(shots)) {
    await writeFile('src/home/' + name + '.webp', Buffer.from(data, 'base64'))
  }
} finally {
  await server?.close()
  await browser.close()
}
