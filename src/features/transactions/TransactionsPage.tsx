import { MagnifyingGlassIcon, ReceiptIcon } from '@phosphor-icons/react'
import { Download, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PeriodPicker } from '@/components/ui/PeriodPicker'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Button } from '@/components/ui/Button'
import { EmptyState, LiveContent, LoadError, Skeleton } from '@/components/ui/feedback'
import { inputClass } from '@/components/ui/Field'
import { useAuthors } from '@/features/team/TeamProvider'
import { cn } from '@/lib/cn'
import { datesBetween, dayLabel, monthLabel } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { monthRange, periodLabel, periodRange, shiftPeriod } from '@/lib/period'
import { getCategory, getPaymentMethod, getPaymentStatus, getTransportLabel } from './catalog'
import { downloadCsv } from './exportCsv'
import { DayStrip } from './DayStrip'
import { groupBy, sumTotals } from './summary'
import { formatQuantity } from './quantity'
import { NewEntryButtons } from './NewEntryButtons'
import { useTransactionEditor } from './TransactionEditorProvider'
import { TransactionRow } from './TransactionRow'
import type { TransactionType } from './types'
import { usePeriod } from './usePeriod'
import { useTransactions } from './useTransactions'

type TypeFilter = TransactionType | 'all'

const FILTERS: { value: TypeFilter; label: string; activeClass?: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'income', label: 'Ingresos', activeClass: 'bg-income text-white' },
  { value: 'expense', label: 'Egresos', activeClass: 'bg-expense text-white' },
]

/** Lowercase without accents, so "cafe" finds "Café". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export function TransactionsPage() {
  const [period, setPeriod] = usePeriod()
  const selectedDay = period.unit === 'day' ? period.date : null
  // A single day keeps its whole month at hand, to move between days at once.
  const range = selectedDay ? monthRange(selectedDay.slice(0, 7)) : periodRange(period)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [search, setSearch] = useState('')
  const { openNew } = useTransactionEditor()
  const { creatorOf } = useAuthors()
  const { transactions, isLoading, isSyncing, hasError } = useTransactions(range.from, range.to)

  // The pressed day responds first; the list, which may be long, follows.
  const listedDay = useDeferredValue(selectedDay)
  const inPeriod = useMemo(
    () => (listedDay ? transactions.filter((item) => item.date === listedDay) : transactions),
    [transactions, listedDay],
  )

  const visible = useMemo(() => {
    const term = normalize(search.trim())
    return inPeriod.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false
      const text = [
        item.title,
        getCategory(item.category).label,
        getPaymentMethod(item.paymentMethod).label,
        // Only what the row shows can be found.
        ...(item.type === 'income'
          ? [
              getPaymentStatus(item.paymentStatus)?.label,
              item.customer,
              getTransportLabel(item),
              item.plate,
            ]
          : [item.supplier]),
        item.phone,
        formatQuantity(item.quantity, item.unit),
        item.note,
        creatorOf(item),
      ].join(' ')
      return normalize(text).includes(term)
    })
  }, [inPeriod, typeFilter, search, creatorOf])

  const totals = sumTotals(visible)
  const emptyTitle = {
    day: 'Sin movimientos este día',
    week: 'Sin movimientos esta semana',
    month: `Sin movimientos en ${monthLabel(period.date.slice(0, 7)).toLowerCase()}`,
  }[period.unit]
  const fileName = {
    day: period.date,
    week: `${range.from}-a-${range.to}`,
    month: period.date.slice(0, 7),
  }[period.unit]

  function renderList() {
    if (isLoading) return <Skeleton className="h-96" />
    if (hasError) return <LoadError />
    if (inPeriod.length === 0) {
      return (
        <EmptyState
          icon={ReceiptIcon}
          title={emptyTitle}
          description="Registra una venta o un gasto para empezar a ver tu saldo."
          action={<Button onClick={() => openNew()}>Registrar movimiento</Button>}
        />
      )
    }
    if (visible.length === 0) {
      return (
        <EmptyState
          icon={MagnifyingGlassIcon}
          title="Ningún movimiento coincide"
          description="Prueba con otra palabra o cambia el filtro."
        />
      )
    }
    return [...groupBy(visible, (item) => item.date)].map(([date, items]) => (
      <section key={date} className="grid grid-cols-1 gap-2">
        <header className="flex justify-between gap-3 px-2 pt-2 text-sm text-muted">
          <h2 className="font-semibold">{dayLabel(date)}</h2>
          <span className="tabular-nums">{formatMoney(sumTotals(items).balance)}</span>
        </header>
        {items.map((item) => (
          <TransactionRow key={item.id} transaction={item} />
        ))}
      </section>
    ))
  }

  return (
    <>
      <PageHeader title="Movimientos">
        <PeriodPicker
          period={period}
          onChange={setPeriod}
          label={periodLabel(period)}
          shift={shiftPeriod}
        />
        <NewEntryButtons className="max-lg:hidden" />
      </PageHeader>

      <DayStrip
        dates={datesBetween(range.from, range.to)}
        transactions={transactions}
        selected={selectedDay}
        onSelect={(day) =>
          setPeriod(day ? { unit: 'day', date: day } : { unit: 'month', date: period.date })
        }
      />
      <NewEntryButtons className="mb-4 lg:hidden" />

      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Buscar movimientos</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por título, cliente o placa"
            className={cn(inputClass, 'rounded-full bg-surface pl-11 shadow-card')}
          />
        </label>
        <SegmentedControl
          label="Filtrar por tipo"
          options={FILTERS}
          value={typeFilter}
          onChange={setTypeFilter}
        />
      </div>

      <LiveContent isSyncing={isSyncing}>
        {visible.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
              <Total label="Ingresos" value={totals.income} className="text-income" />
              <Total label="Egresos" value={totals.expense} className="text-expense" />
              <Total label="Saldo" value={totals.balance} />
            </dl>
            <Button
              variant="ghost"
              className="-ml-4 text-sm sm:ml-0"
              onClick={() => downloadCsv(visible, creatorOf, `movimientos-${fileName}.csv`)}
            >
              <Download aria-hidden className="size-4" />
              Exportar CSV
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">{renderList()}</div>
      </LiveContent>
    </>
  )
}

interface TotalProps {
  label: string
  value: number
  className?: string
}

function Total({ label, value, className }: TotalProps) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={cn('font-semibold', className)}>{formatMoney(value)}</dd>
    </div>
  )
}
