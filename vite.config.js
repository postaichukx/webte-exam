import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {defineConfig} from 'vite'

// V samostatnej vetve B čítame dosku A z lokálneho Git objektu.
// Po spojení vetiev Vite obsluhuje všetky súbory priamo z disku.
function boardFromGit() {
  const files = new Map()
  const ref = 'origin/feature/a-board'
  for (const path of ['css/board.css', 'data/a.json', 'js/board/index.js',
    'js/board/draw.js', 'js/board/geometry.js', 'js/board/video.js']) {
    const content = execFileSync('git', ['show', ref + ':' + path])
    files.set('/' + path, content)
  }
  return {
    name: 'iskra-board',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './board/index.js' && importer === resolve('js/app.js')) {
        return resolve('js/board/index.js')
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0]
        if (!files.has(path)) return next()
        const type = path.endsWith('.css') ? 'text/css' :
          path.endsWith('.json') ? 'application/json' : 'text/javascript'
        res.setHeader('Content-Type', type + '; charset=utf-8')
        res.end(files.get(path))
      })
    }
  }
}

export default defineConfig({
  optimizeDeps: {noDiscovery: true},
  plugins: existsSync('js/board/index.js') ? [] : [boardFromGit()]
})
