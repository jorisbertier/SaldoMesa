import { FilePdfIcon, LockSimpleIcon } from '@phosphor-icons/react'
import { LoaderCircle } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { cn } from '@/lib/cn'
import { AnalysisResult } from './AnalysisResult'
import { useAnalysis } from './useAnalysis'

/** Stands on its own: it neither reads nor creates transactions. */
export function AnalysisPage() {
  const { state, analyze } = useAnalysis()
  const isBusy = state.status === 'loading' || state.status === 'analyzing'

  return (
    <>
      <PageHeader title="Analizar" />
      <div className="grid grid-cols-1 gap-4">
        <FilePicker
          isBusy={isBusy}
          isCompact={state.status === 'done'}
          title={
            state.status === 'loading'
              ? 'Preparando el analizador…'
              : state.status === 'analyzing'
                ? 'Leyendo tu extracto…'
                : state.status === 'done'
                  ? 'Analizar otro extracto'
                  : 'Elige tu extracto en PDF'
          }
          description={
            state.status === 'loading'
              ? 'La primera vez puede tardar un poco más.'
              : state.status === 'idle' || state.status === 'error'
                ? 'Extracto de cuenta Altoke (BancoSol). También puedes arrastrarlo aquí.'
                : state.fileName
          }
          onSelect={(file) => void analyze(file)}
        />
        {state.status === 'error' && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 font-medium text-danger">
            {state.message}
          </p>
        )}
        {state.status === 'done' && <AnalysisResult analysis={state.analysis} />}
      </div>
    </>
  )
}

interface FilePickerProps {
  isBusy: boolean
  isCompact: boolean
  title: string
  description: string
  onSelect: (file: File) => void
}

function FilePicker({ isBusy, isCompact, title, description, onSelect }: FilePickerProps) {
  const [isDragging, setIsDragging] = useState(false)

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files[0]
    if (file && !isBusy) onSelect(file)
  }

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex items-center gap-4 rounded-3xl border-2 border-dashed bg-surface p-5 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand',
        isDragging ? 'border-ink bg-sunken' : 'border-line',
        isBusy ? 'cursor-progress' : 'cursor-pointer hover:border-muted',
        !isCompact && 'flex-col py-12 text-center',
      )}
    >
      <input
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        disabled={isBusy}
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Allows choosing the same file again.
          event.target.value = ''
          if (file) onSelect(file)
        }}
      />
      <span
        className={cn(
          'grid shrink-0 place-items-center rounded-full bg-sunken',
          isCompact ? 'size-12' : 'size-20',
        )}
      >
        {isBusy ? (
          <LoaderCircle aria-hidden className="size-7 animate-spin" />
        ) : (
          <FilePdfIcon aria-hidden weight="fill" className={isCompact ? 'size-6' : 'size-9'} />
        )}
      </span>
      <span className="min-w-0" role="status">
        <span className={cn('block font-bold', !isCompact && 'text-xl tracking-tight')}>
          {title}
        </span>
        <span className="mt-1 block text-muted wrap-anywhere">{description}</span>
        {!isCompact && (
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted">
            <LockSimpleIcon aria-hidden weight="fill" className="size-4 shrink-0" />
            El archivo no sale de tu dispositivo.
          </span>
        )}
      </span>
    </label>
  )
}
