import react from '@vitejs/plugin-react'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/**
 * Dev-only endpoint used when updating game data: the browser posts each
 * agent's kit (read from its Prydwen page) here and it is saved to raw-data/.
 * `npm run gen` then turns raw-data/ into src/data/generated/.
 */
function importEndpoint(): Plugin {
  return {
    name: 'zzz-import-endpoint',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__import', (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.setHeader('Access-Control-Allow-Headers', 'content-type')
        res.setHeader('Access-Control-Allow-Private-Network', 'true')
        if (req.method === 'OPTIONS') return void res.end()
        if (req.method !== 'POST') {
          res.statusCode = 405
          return void res.end()
        }
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          try {
            const { kind, slug, data } = JSON.parse(body) as { kind: string; slug: string; data: unknown }
            if (!/^[a-z0-9-]+$/.test(slug) || !/^[a-z]+$/.test(kind)) throw new Error('bad name')
            const dir = resolve(import.meta.dirname, 'raw-data', kind)
            mkdirSync(dir, { recursive: true })
            writeFileSync(resolve(dir, `${slug}.json`), JSON.stringify(data, null, 1))
            res.end('ok')
          } catch (e) {
            res.statusCode = 400
            res.end(String(e))
          }
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative paths so the build also works from a sub-folder (e.g. GitHub Pages).
  base: './',
  plugins: [react(), importEndpoint()],
})
