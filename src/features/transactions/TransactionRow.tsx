import { memo } from 'react'
import { useAuthors, useTeam } from '@/features/team/TeamProvider'
import { cn } from '@/lib/cn'
import { boliviaTimeLabel, dayLabel } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { getCategory, getPaymentMethod, getPaymentStatus, getTransportLabel } from './catalog'
import { formatQuantity } from './quantity'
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
  const status = isIncome ? getPaymentStatus(transaction.paymentStatus) : undefined
  const StatusIcon = status?.icon
  const details = [
    showDate && dayLabel(transaction.date),
    // Working alone, the name would only be noise.
    members.length > 1 && creatorOf(transaction),
    transaction.title && label,
    getPaymentMethod(transaction.paymentMethod).label,
    transaction.note,
  ].filter(Boolean)
  const createdAt = transaction.createdAt.toDate()
  const extras = [
    { label: 'Cantidad', value: formatQuantity(transaction.quantity, transaction.unit) },
    { label: 'Cliente', value: isIncome && transaction.customer },
    { label: 'Proveedor', value: !isIncome && transaction.supplier },
    { label: 'Teléfono', value: transaction.phone },
    { label: 'Transporte', value: isIncome && getTransportLabel(transaction) },
    { label: 'Placa', value: isIncome && transaction.plate },
  ].filter(({ value }) => value)

  return (
    <button
      type="button"
      onClick={() => openExisting(transaction)}
      className="block w-full rounded-[1.25rem] bg-surface p-3 pr-4 text-left shadow-card transition active:scale-[0.99] hover:bg-sunken"
    >
      <span className="flex items-start gap-3">
        <span
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-2xl',
            isIncome ? 'bg-income-soft text-income' : 'bg-expense-soft text-expense',
          )}
        >
          <Icon aria-hidden weight="fill" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold wrap-anywhere">{transaction.title || label}</span>
          <span className="block text-sm text-muted wrap-anywhere">{details.join(' · ')}</span>
        </span>
        <span className="shrink-0 text-right tabular-nums">
          <span className={cn('block font-semibold', isIncome ? 'text-income' : 'text-expense')}>
            <span className="sr-only">{isIncome ? 'Ingreso' : 'Egreso'}</span>
            <span aria-hidden>{isIncome ? '+' : '−'}</span> {formatMoney(transaction.amountCents)}
          </span>
          <time dateTime={createdAt.toISOString()} className="block text-sm text-muted">
            <span className="sr-only">Registrado: </span>
            {boliviaTimeLabel(createdAt, transaction.date)}
          </time>
        </span>
      </span>
      {(status || extras.length > 0) && (
        <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm sm:pl-14">
          {status && StatusIcon && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-2 font-medium',
                status.id === 'paid' ? 'bg-income-soft' : 'bg-pending-soft',
              )}
            >
              <StatusIcon
                aria-hidden
                weight="fill"
                className={cn('size-4', status.id === 'paid' ? 'text-income' : 'text-pending')}
              />
              {status.label}
            </span>
          )}
          {extras.map(({ label: name, value }) => (
            <span key={name} className="min-w-0 wrap-anywhere">
              <span className="text-muted">{name}:</span>{' '}
              <span className="font-medium">{value}</span>
            </span>
          ))}
        </span>
      )}
    </button>
  )
})
