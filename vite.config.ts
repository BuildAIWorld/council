import { emblem } from '@myaiworld/assets/branding'
import { directCondition } from '@myaiworld/vara/networks'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defaultClientConditions, defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const local = mode === 'council'
  if (local && (process.env.COUNCIL_PROFILE !== undefined || process.env.VARA_WORLD !== undefined))
    throw Error('Unexpected Council profile or world override')
  const environment = process.env.VARA_NETWORK ?? 'dev'
  const condition = local ? directCondition(environment) : undefined
  return {
    define: local ? { 'import.meta.env.VARA_NETWORK': JSON.stringify(environment) } : undefined,
    build: { outDir: local ? 'dist-council' : 'dist' },
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'council-brand',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replaceAll('__COUNCIL_EMBLEM__', emblem),
        },
      },
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
      ...(condition && { conditions: [...defaultClientConditions, condition] }),
    },
  }
})
