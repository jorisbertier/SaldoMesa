import type { ReactNode } from 'react'
import { Card } from '@/components/ui/Card'
import { getCategory } from '@/features/transactions/catalog'
import { percentChange, type SalesStats as Stats } from '@/features/transactions/summary'
import type { Transaction } from '@/features/transactions/types'
import { dayLabel } from '@/lib/dates'
import { formatMoney } from '@/lib/money'

interface SalesStatsProps {
  current: Stats
  previous: Stats
  comparisonLabel: string
  /** Days of the period so far. */
  elapsedDays: number
}

export function SalesStats({ current, previous, comparisonLabel, elapsedDays }: SalesStatsProps) {
  const change = percentChange(current.averagePerDay, previous.averagePerDay)
  return (
    <StatRow>
      <Stat label="Venta promedio por día" value={formatMoney(current.averagePerDay)}>
        {change === null
          ? 'En los días con ventas'
          : `${change > 0 ? '+' : ''}${change}% ${comparisonLabel}`}
      </Stat>
      <Stat label="Mejor día" value={current.best ? formatMoney(current.best.amountCents) : '—'}>
        {current.best ? dayLabel(current.best.date) : 'Todavía sin ventas'}
      </Stat>
      <Stat label="Días con ventas" value={`${current.dayCount} de ${elapsedDays}`}>
        {current.dayCount === elapsedDays ? 'Vendiste todos los días' : 'Con al menos una venta'}
      </Stat>
    </StatRow>
  )
}

/** A single day has no daily average, so it is described sale by sale. */
export function DayStats({ transactions }: { transactions: Transaction[] }) {
  const sales = transactions.filter((item) => item.type === 'income')
  const total = sales.reduce((sum, item) => sum + item.amountCents, 0)
  const largest = sales.reduce<Transaction | null>(
    (best, item) => (best && best.amountCents >= item.amountCents ? best : item),
    null,
  )
  return (
    <StatRow>
      <Stat label="Ventas registradas" value={String(sales.length)}>
        {sales.length === 1 ? 'Un ingreso en el día' : 'Ingresos en el día'}
      </Stat>
      <Stat
        label="Promedio por venta"
        value={largest ? formatMoney(Math.round(total / sales.length)) : '—'}
      >
        {largest ? 'Por cada ingreso registrado' : 'Todavía sin ventas'}
      </Stat>
      <Stat label="Venta más alta" value={largest ? formatMoney(largest.amountCents) : '—'}>
        {largest ? largest.title || getCategory(largest.category).label : 'Todavía sin ventas'}
      </Stat>
    </StatRow>
  )
}

function StatRow({ children }: { children: ReactNode }) {
  return (
    <Card className="lg:col-span-3">
      <dl className="grid gap-5 max-sm:divide-y max-sm:divide-line sm:grid-cols-3 sm:gap-8">
        {children}
      </dl>
    </Card>
  )
}

function Stat({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="min-w-0 max-sm:not-last:pb-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tracking-[-0.03em]">{value}</dd>
      <dd className="mt-1 text-sm text-muted">{children}</dd>
    </div>
  )
}
