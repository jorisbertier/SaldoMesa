import { WarningCircleIcon, type Icon } from '@phosphor-icons/react'
import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-3xl bg-line/70', className)} />
}

export function FullPageLoader() {
  return (
    <div role="status" className="grid min-h-[60dvh] place-items-center text-brand">
      <LoaderCircle aria-hidden className="size-8 animate-spin" />
      <span className="sr-only">Cargando</span>
    </div>
  )
}

/** Dims provisional data until the server confirms it. The delay avoids flicker. */
export function LiveContent({ isSyncing, children }: { isSyncing: boolean; children: ReactNode }) {
  return (
    <div
      aria-busy={isSyncing}
      className={cn('transition-opacity duration-300', isSyncing && 'opacity-40 delay-200')}
    >
      {children}
    </div>
  )
}

interface EmptyStateProps {
  icon: Icon
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon: IconComponent, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="mb-5 grid size-20 place-items-center rounded-full bg-surface shadow-card ring-1 ring-line">
        <IconComponent aria-hidden weight="fill" className="size-8" />
      </span>
      <h3 className="text-xl font-bold tracking-tight">{title}</h3>
      <p className="mt-1 max-w-xs text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadError() {
  return (
    <EmptyState
      icon={WarningCircleIcon}
      title="No pudimos cargar tus datos"
      description="Revisa tu conexión y recarga la página."
      action={
        <button
          type="button"
          onClick={() => location.reload()}
          className="min-h-11 font-semibold text-brand underline underline-offset-4"
        >
          Recargar
        </button>
      }
    />
  )
}
