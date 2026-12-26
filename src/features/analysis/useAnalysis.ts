import { useEffect, useRef, useState } from 'react'
import type { Analysis, WorkerMessage } from './types'

type State =
  | { status: 'idle' }
  | { status: 'loading' | 'analyzing'; fileName: string }
  | { status: 'done'; fileName: string; analysis: Analysis }
  | { status: 'error'; message: string }

const MAX_BYTES = 20 * 1024 * 1024

/** Runs the Python analysis in a worker, so the page never freezes. Nothing is stored. */
export function useAnalysis() {
  const [state, setState] = useState<State>({ status: 'idle' })
  const workerRef = useRef<Worker | null>(null)

  useEffect(
    () => () => {
      workerRef.current?.terminate()
      workerRef.current = null
    },
    [],
  )

  async function analyze(file: File) {
    if (file.size > MAX_BYTES) {
      setState({ status: 'error', message: 'El archivo es demasiado grande (máximo 20 MB).' })
      return
    }
    const fileName = file.name
    setState({ status: 'loading', fileName })

    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
      setState({ status: 'error', message: 'No pudimos leer el archivo. Vuelve a elegirlo.' })
      return
    }

    const worker = (workerRef.current ??= new Worker(
      new URL('./analysisWorker.ts', import.meta.url),
      { type: 'module' },
    ))
    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === 'ready') setState({ status: 'analyzing', fileName })
      else if (data.type === 'done') setState({ status: 'done', fileName, analysis: data.analysis })
      else setState({ status: 'error', message: data.message })
    }
    worker.onerror = () => {
      worker.terminate()
      workerRef.current = null
      setState({ status: 'error', message: 'No pudimos cargar el analizador. Revisa tu conexión.' })
    }
    worker.postMessage(bytes, [bytes.buffer])
  }

  return { state, analyze }
}
