import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface CardProps {
  title?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, action, className, children }: CardProps) {
  return (
    <section className={cn('rounded-3xl bg-surface p-5 shadow-card sm:p-6', className)}>
      {(title || action) && (
        <header className="mb-4 flex min-h-8 items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
