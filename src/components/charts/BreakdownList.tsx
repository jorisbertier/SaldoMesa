import { ArrowDown, ArrowUp } from 'lucide-react'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import type { BreakdownItem } from '@/features/transactions/summary'

interface BreakdownListProps {
  /** Items with a `change` also show how they compare with the previous period. */
  items: (BreakdownItem & { change?: number | null })[]
  getLabel: (key: string) => string
  color: 'income' | 'expense'
  emptyText: string
}

/** Ranked horizontal bars; every value is printed, so no tooltip is needed. */
export function BreakdownList({ items, getLabel, color, emptyText }: BreakdownListProps) {
  if (items.length === 0) return <p className="py-6 text-center text-muted">{emptyText}</p>

  const largest = items[0]!.share
  return (
    <ul className="grid gap-4">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex justify-between gap-3">
            <span className="min-w-0 wrap-break-word">{getLabel(item.key)}</span>
            <span className="shrink-0 tabular-nums">
              <strong className="font-semibold">{formatMoney(item.amountCents)}</strong>
              <span className="ml-2 inline-block w-10 text-right text-sm text-muted">
                {Math.round(item.share * 100)}%
              </span>
            </span>
          </div>
          <div
            className={cn(
              'mt-1.5 h-2 rounded-r transition-[width] duration-500 ease-out',
              color === 'income' ? 'bg-income' : 'bg-expense',
            )}
            style={{ width: `${(item.share / largest) * 100}%` }}
          />
          {item.change !== undefined && <Change cents={item.change} />}
        </li>
      ))}
    </ul>
  )
}

/** For expenses: spending more is red, spending less is green. */
function Change({ cents }: { cents: number | null }) {
  const className = 'mt-1.5 flex items-center gap-1 text-sm'
  if (cents === null) return <p className={cn(className, 'text-muted')}>Antes sin gasto</p>
  if (cents === 0) return <p className={cn(className, 'text-muted')}>Igual que antes</p>
  const isMore = cents > 0
  const Icon = isMore ? ArrowUp : ArrowDown
  return (
    <p className={cn(className, isMore ? 'text-expense' : 'text-income')}>
      <Icon aria-hidden className="size-3.5" />
      {formatMoney(Math.abs(cents))} {isMore ? 'más' : 'menos'}
    </p>
  )
}
