import { memo } from 'react'
import { useAuthors, useTeam } from '@/features/team/TeamProvider'
import { cn } from '@/lib/cn'
import { dayLabel } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { getCategory, getPaymentMethod } from './catalog'
import { useTransactionEditor } from './TransactionEditorProvider'
import type { Transaction } from './types'

interface TransactionRowProps {
  transaction: Transaction
  showDate?: boolean
}

/** Memoized: long lists stay on screen while days and filters change. */
export const TransactionRow = memo(function TransactionRow({
  transaction,
  showDate = false,
}: TransactionRowProps) {
  const { openExisting } = useTransactionEditor()
  const { members } = useTeam()
  const { creatorOf } = useAuthors()
  const { label, icon: Icon } = getCategory(transaction.category)
  const isIncome = transaction.type === 'income'
  const details = [
    showDate && dayLabel(transaction.date),
    // Working alone, the name would only be noise.
    members.length > 1 && creatorOf(transaction),
    transaction.title && label,
    getPaymentMethod(transaction.paymentMethod).label,
    transaction.note,
  ].filter(Boolean)

  return (
    <button
      type="button"
      onClick={() => openExisting(transaction)}
      className="flex w-full items-center gap-3 rounded-[1.25rem] bg-surface p-3 pr-4 text-left shadow-card transition active:scale-[0.99] hover:bg-sunken"
    >
      <span
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-2xl',
          isIncome ? 'bg-income-soft text-income' : 'bg-expense-soft text-expense',
        )}
      >
        <Icon aria-hidden weight="fill" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{transaction.title || label}</span>
        <span className="block truncate text-sm text-muted">{details.join(' · ')}</span>
      </span>
      <span
        className={cn(
          'shrink-0 font-semibold tabular-nums',
          isIncome ? 'text-income' : 'text-expense',
        )}
      >
        <span className="sr-only">{isIncome ? 'Ingreso' : 'Egreso'}</span>
        <span aria-hidden>{isIncome ? '+' : '−'}</span> {formatMoney(transaction.amountCents)}
      </span>
    </button>
  )
})
