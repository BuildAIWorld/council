import { emblem } from '@myaiworld/assets/branding'
import { supportsManagement } from '@myaiworld/vara/council'
import { deployment } from './deployment.ts'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const local = mode === 'council' ? deployment() : undefined
  return {
    define: {
      __councilRehearsal: JSON.stringify(local?.rehearsal ?? false),
      __councilManagement: JSON.stringify(!!local && supportsManagement(local.pin)),
      __councilWorlds: JSON.stringify(local ? [local.pin] : []),
    },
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
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }
})
