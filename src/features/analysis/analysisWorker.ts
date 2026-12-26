import type { PyodideInterface } from 'pyodide'
import analysisSource from './python/analysis.py?raw'
import pypdfUrl from './python/pypdf-7.4.2-py3-none-any.whl?url'
import statementSource from './python/statement.py?raw'
import type { Analysis, WorkerMessage } from './types'

/** Folder with the Python runtime, set in vite.config.ts. */
declare const __PYODIDE_URL__: string

type Analyze = (pdf: Uint8Array) => string

const send = (message: WorkerMessage) => self.postMessage(message)

async function loadAnalyzer(): Promise<Analyze> {
  const indexURL = new URL(__PYODIDE_URL__, self.location.origin).href
  const [{ loadPyodide }, wheel] = await Promise.all([
    import(/* @vite-ignore */ `${indexURL}pyodide.mjs`) as Promise<typeof import('pyodide')>,
    fetch(pypdfUrl).then((response) => {
      if (!response.ok) throw new Error(`pypdf: ${response.status}`)
      return response.arrayBuffer()
    }),
  ])
  const python: PyodideInterface = await loadPyodide({ indexURL })
  python.unpackArchive(wheel, 'whl')
  python.FS.writeFile('statement.py', statementSource)
  python.FS.writeFile('analysis.py', analysisSource)
  return python.runPython(`
import sys, os
sys.path.insert(0, os.getcwd())
from analysis import analyze
lambda pdf: analyze(pdf.to_bytes())
`) as Analyze
}

let analyzer: Promise<Analyze> | undefined

self.onmessage = async ({ data }: MessageEvent<Uint8Array>) => {
  let analyze: Analyze
  try {
    analyze = await (analyzer ??= loadAnalyzer())
  } catch (error) {
    // Lets the next attempt load it again.
    analyzer = undefined
    console.error('Python could not be loaded', error)
    send({ type: 'error', message: 'No pudimos cargar el analizador. Revisa tu conexión.' })
    return
  }
  send({ type: 'ready' })
  try {
    const result = JSON.parse(analyze(data)) as Analysis | { error: string }
    if ('error' in result) send({ type: 'error', message: result.error })
    else send({ type: 'done', analysis: result })
  } catch (error) {
    console.error('Statement analysis failed', error)
    send({ type: 'error', message: 'No pudimos analizar este extracto.' })
  }
}
