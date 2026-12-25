import type { ReactNode } from 'react'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3 lg:mb-7">
      <h1 className="text-3xl font-bold tracking-[-0.035em]">{title}</h1>
      <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">{children}</div>
    </header>
  )
}
