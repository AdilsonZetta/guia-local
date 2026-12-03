import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import {
  compileAppBaseRuntime,
  rewriteRelativeAssetTags,
} from './scripts/rewrite-asset-urls.ts'

function pagesBasePlugin(): Plugin {
  return {
    name: 'uixi-pages-base',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return rewriteRelativeAssetTags(html, compileAppBaseRuntime())
      },
    },
    writeBundle(options) {
      const dir = options.dir
      if (!dir) return
      const html = readFileSync(resolve(dir, 'index.html'), 'utf8')
      if (html.includes('src="./') || html.includes('href="./')) {
        throw new Error(
          'dist/index.html ainda tem URL relativa. O script de base não cobriu todas as tags.',
        )
      }
      if (!html.includes('data-uixi-asset-base')) {
        throw new Error('dist/index.html sem o script que escolhe a base do Uixi.')
      }
      copyFileSync(resolve(dir, 'index.html'), resolve(dir, '404.html'))
    },
  }
}

export default defineConfig(({ command }) => ({
  // Dev stays on /guia-local/. The production build emits relative URLs and
  // index.html rewrites them to / on uixi.com.br or /guia-local/ on github.io.
  base: command === 'build' ? './' : '/guia-local/',
  plugins: [react(), tailwindcss(), pagesBasePlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
