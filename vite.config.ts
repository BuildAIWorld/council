import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

// Only the explicitly selected local build can include the development adapter.
function councilBuild() {
  if ((process.env.VARA_NETWORK || 'dev') !== 'dev') throw Error('Council requires local DEV')
  const sdk = resolve(
    process.env.MAW_FOUNDATION_SDK_DIR || process.env.COUNCIL_SDK_DIR || '../blockchain/vara/dist',
  )
  const worlds = JSON.parse(readFileSync(resolve(sdk, 'foundation.council.json'), 'utf8'))
  const game = JSON.parse(readFileSync(resolve(sdk, 'foundation.world.json'), 'utf8'))
  const source = readFileSync(resolve(sdk, 'foundation.council.mjs'))
  const pin = worlds[0]
  if (
    !Array.isArray(worlds) ||
    worlds.length !== 1 ||
    pin?.deployment !== 28 ||
    pin.abi !== 28 ||
    pin.root?.address !== game.registry ||
    pin.root?.origin !== game.world ||
    pin.block !== game.first ||
    !Array.isArray(pin.codes) ||
    pin.codes.length !== 10 ||
    new Set(pin.codes).size !== 10 ||
    pin.root?.code !== pin.codes[0] ||
    ![pin.network, pin.block, pin.root.address, pin.root.origin, pin.birth, ...pin.codes].every(
      (id) => typeof id === 'string' && /^0x[0-9a-f]{64}$/.test(id) && !/^0x0+$/.test(id),
    ) ||
    ![pin.network, ...pin.codes].every((id) => source.includes(id))
  )
    throw Error('Inconsistent DEV council bundle. Run foundation:browser in blockchain/vara.')
  return {
    define: { __councilWorlds: JSON.stringify(worlds) },
    build: { outDir: 'dist-council' },
    plugins: [
      {
        name: 'council-local-sdk',
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'council.browser.mjs', source })
        },
      } satisfies Plugin,
    ],
  }
}

export default defineConfig(({ mode }) => {
  const local = mode === 'council' ? councilBuild() : undefined
  return {
    ...local,
    base: './',
    plugins: [react(), tailwindcss(), ...(local?.plugins ?? [])],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }
})
