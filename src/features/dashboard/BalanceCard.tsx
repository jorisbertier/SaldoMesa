import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import type { Totals } from '@/features/transactions/summary'
import { percentChange } from '@/features/transactions/summary'
import { formatMoney } from '@/lib/money'

interface BalanceCardProps {
  title: string
  totals: Totals
  previous: Totals
  comparisonLabel: string
}

export function BalanceCard({ title, totals, previous, comparisonLabel }: BalanceCardProps) {
  const change = percentChange(totals.balance, previous.balance)
  const margin = totals.income > 0 ? Math.round((totals.balance / totals.income) * 100) : null
  const ChangeIcon = !change ? Minus : change > 0 ? TrendingUp : TrendingDown

  return (
    <section className="flex flex-col rounded-3xl bg-hero">
      <div className="flex flex-1 flex-col p-6">
        <h2 className="text-muted">{title}</h2>
        <p className="mt-1 text-[clamp(1.9rem,8.5vw,2.5rem)] leading-tight font-bold tracking-[-0.04em]">
          {formatMoney(totals.balance)}
        </p>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted">
          {change === null ? (
            'Sin datos anteriores para comparar'
          ) : (
            <>
              <ChangeIcon aria-hidden className="size-4 shrink-0" />
              <span>
                <strong className="font-semibold text-ink">
                  {change > 0 ? '+' : ''}
                  {change}%
                </strong>{' '}
                {comparisonLabel}
              </span>
            </>
          )}
        </p>
        <dl className="mt-auto grid gap-3 pt-7">
          <Line label="Ingresos" value={formatMoney(totals.income)} />
          <Line label="Egresos" value={formatMoney(totals.expense)} />
          <Line label="Margen" value={margin === null ? '—' : `${margin}%`} />
        </dl>
      </div>
    </section>
  )
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2 border-t border-ink/10 pt-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
