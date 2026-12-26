import { createReadStream, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const pyodideFile = (name: string) =>
  fileURLToPath(new URL(`./node_modules/pyodide/${name}`, import.meta.url))
const { version } = JSON.parse(readFileSync(pyodideFile('package.json'), 'utf8')) as {
  version: string
}
const PYODIDE_PATH = `assets/pyodide-${version}/`
const PYODIDE_FILES: Record<string, string> = {
  'pyodide.mjs': 'text/javascript',
  'pyodide.asm.mjs': 'text/javascript',
  'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip',
  'pyodide-lock.json': 'application/json',
}

/** Serves Python for the browser from our own site: it reads bank statements. */
function pyodide(): Plugin {
  return {
    name: 'pyodide',
    config: () => ({ define: { __PYODIDE_URL__: JSON.stringify(`/${PYODIDE_PATH}`) } }),
    configureServer(server) {
      server.middlewares.use(`/${PYODIDE_PATH}`, (request, response, next) => {
        const name = request.url?.slice(1).split('?')[0] ?? ''
        const type = PYODIDE_FILES[name]
        if (!type) return next()
        response.setHeader('Content-Type', type)
        createReadStream(pyodideFile(name)).pipe(response)
      })
    },
    generateBundle() {
      for (const name of Object.keys(PYODIDE_FILES)) {
        this.emitFile({
          type: 'asset',
          fileName: PYODIDE_PATH + name,
          source: readFileSync(pyodideFile(name)),
        })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pyodide()],
  worker: { format: 'es' },
  server: { port: 5180 },
  // Reached through a lazy import, so Vite would otherwise discover them late and reload.
  optimizeDeps: { include: ['firebase/app', 'firebase/auth', 'firebase/firestore'] },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
