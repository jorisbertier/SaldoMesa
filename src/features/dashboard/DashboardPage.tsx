import { ForkKnifeIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { BalanceChart } from '@/components/charts/BalanceChart'
import { BreakdownList } from '@/components/charts/BreakdownList'
import { CashFlowChart, type CashFlowPoint } from '@/components/charts/CashFlowChart'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, LiveContent, LoadError, Skeleton } from '@/components/ui/feedback'
import { PeriodPicker } from '@/components/ui/PeriodPicker'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { getCategory, getPaymentMethod } from '@/features/transactions/catalog'
import {
  breakdown,
  compareBreakdown,
  cumulativeBalance,
  groupBy,
  salesStats,
  sumTotals,
} from '@/features/transactions/summary'
import { NewEntryButtons } from '@/features/transactions/NewEntryButtons'
import { useTransactionEditor } from '@/features/transactions/TransactionEditorProvider'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import type { PaymentMethod, Transaction } from '@/features/transactions/types'
import { usePeriod } from '@/features/transactions/usePeriod'
import { useTransactions } from '@/features/transactions/useTransactions'
import {
  addDays,
  datesBetween,
  dayLongLabel,
  monthName,
  shortWeekdayName,
  today,
  weekdayIndex,
  weekdayName,
} from '@/lib/dates'
import {
  comparePeriod,
  isInRange,
  periodLabel,
  periodRange,
  shiftPeriod,
  type DateRange,
  type PeriodUnit,
} from '@/lib/period'
import { BalanceCard } from './BalanceCard'
import { DayStats, SalesStats } from './SalesStats'

const RECENT_COUNT = 5

type ChartView = 'daily' | 'balance'

const CHART_VIEWS: { value: ChartView; label: string }[] = [
  { value: 'daily', label: 'Por día' },
  { value: 'balance', label: 'Saldo' },
]

const expensesByCategory = (transactions: Transaction[]) =>
  breakdown(
    transactions.filter((item) => item.type === 'expense'),
    (item) => item.category,
  )

/** Dates of the period so far, counting any transaction dated ahead. */
function getElapsedDates({ from, to }: DateRange, transactions: Transaction[]) {
  if (to < today()) return datesBetween(from, to)
  const last = transactions.reduce((latest, { date }) => (date > latest ? date : latest), today())
  return datesBetween(from, last < to ? last : to)
}

/** Names the day at a position of a week or a month. */
function describeDay(unit: PeriodUnit, index: number) {
  if (unit === 'week') {
    return {
      axisLabel: shortWeekdayName(index),
      title: `Saldo al ${weekdayName(index).toLowerCase()}`,
    }
  }
  const day = index + 1
  return {
    axisLabel: day === 1 || day % 5 === 0 ? String(day) : '',
    title: `Saldo al día ${day}`,
  }
}

function toDailyPoints(
  unit: PeriodUnit,
  dates: string[],
  transactions: Transaction[],
): CashFlowPoint[] {
  const byDate = groupBy(transactions, (item) => item.date)
  return dates.map((date, index) => {
    const { income, expense } = sumTotals(byDate.get(date) ?? [])
    return {
      key: date,
      axisLabel:
        unit === 'month'
          ? describeDay(unit, index).axisLabel
          : `${shortWeekdayName(weekdayIndex(date))} ${Number(date.slice(8))}`,
      compactAxisLabel: unit === 'month' ? undefined : shortWeekdayName(weekdayIndex(date)),
      fullLabel: dayLongLabel(date),
      income,
      expense,
    }
  })
}

function getTexts(unit: PeriodUnit, date: string) {
  const month = monthName(date)
  return {
    day: {
      balance: 'Saldo del día',
      empty: 'Sin movimientos este día',
      noExpenses: 'Sin egresos este día.',
      noIncome: 'Sin ingresos este día.',
      current: 'Este día',
      previous: '',
    },
    week: {
      balance: 'Saldo de la semana',
      empty: 'Sin movimientos esta semana',
      noExpenses: 'Sin egresos esta semana.',
      noIncome: 'Sin ingresos esta semana.',
      current: 'Esta semana',
      previous: 'Semana anterior',
    },
    month: {
      balance: `Saldo de ${month.toLowerCase()}`,
      empty: `${month} empieza en cero`,
      noExpenses: 'Sin egresos este mes.',
      noIncome: 'Sin ingresos este mes.',
      current: month,
      previous: monthName(comparePeriod({ unit, date }).range.from),
    },
  }[unit]
}

export function DashboardPage() {
  const [period, setPeriod] = usePeriod()
  const { unit, date } = period
  const [chartView, setChartView] = useState<ChartView>('daily')
  const { openNew } = useTransactionEditor()
  const { search } = useLocation()
  // The previous period comes right before, so one query covers both.
  const { transactions, isLoading, isSyncing, hasError } = useTransactions(
    comparePeriod(period).range.from,
    periodRange(period).to,
  )
  const texts = getTexts(unit, date)

  const data = useMemo(() => {
    const range = periodRange({ unit, date })
    const comparison = comparePeriod({ unit, date })
    const current = transactions.filter((item) => isInRange(item.date, range))
    const wholePrevious = transactions.filter((item) => isInRange(item.date, comparison.range))
    const previous = wholePrevious.filter((item) => item.date <= comparison.cutoff)
    const elapsedDates = getElapsedDates(range, current)
    const expenses = expensesByCategory(current)
    const income = current.filter((item) => item.type === 'income')
    // One day alone is not a chart: it is shown at the end of its last week.
    const chartDates = datesBetween(unit === 'day' ? addDays(date, -6) : range.from, range.to)
    return {
      current,
      totals: sumTotals(current),
      previousTotals: sumTotals(previous),
      comparisonName: comparison.name,
      dayCount: chartDates.length,
      elapsedDays: elapsedDates.length,
      balance: cumulativeBalance(current, elapsedDates),
      previousBalance:
        wholePrevious.length > 0
          ? cumulativeBalance(
              wholePrevious,
              datesBetween(comparison.range.from, comparison.range.to),
            )
          : null,
      sales: salesStats(current),
      previousSales: salesStats(previous),
      points: toDailyPoints(unit, chartDates, transactions),
      // With nothing before, every category would read as new.
      expenses:
        previous.length > 0 ? compareBreakdown(expenses, expensesByCategory(previous)) : expenses,
      hasComparison: previous.length > 0 && expenses.length > 0,
      incomeByCategory: breakdown(income, (item) => item.category),
      incomeByMethod: breakdown(income, (item) => item.paymentMethod),
    }
  }, [transactions, unit, date])

  function renderContent() {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80" />
          <Skeleton className="h-80 lg:col-span-2" />
        </div>
      )
    }
    if (hasError) return <LoadError />
    if (data.current.length === 0) {
      return (
        <Card>
          <EmptyState
            icon={ForkKnifeIcon}
            title={texts.empty}
            description="Registra una venta o un gasto y aquí verás tu saldo."
            action={<Button onClick={() => openNew()}>Registrar movimiento</Button>}
          />
        </Card>
      )
    }
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <BalanceCard
          title={texts.balance}
          totals={data.totals}
          previous={data.previousTotals}
          comparisonLabel={`vs. ${data.comparisonName}`}
        />
        <Card
          title={unit === 'day' ? 'Últimos 7 días' : 'Evolución'}
          className="min-w-0 lg:col-span-2"
          action={
            unit !== 'day' && (
              <SegmentedControl
                label="Vista del gráfico"
                options={CHART_VIEWS}
                value={chartView}
                onChange={setChartView}
              />
            )
          }
        >
          {unit === 'day' || chartView === 'daily' ? (
            <CashFlowChart
              points={data.points}
              label="Ingresos y egresos por día"
              highlightedKey={unit === 'day' ? date : undefined}
            />
          ) : (
            <BalanceChart
              key={`${unit}/${periodRange(period).from}`}
              label="Saldo acumulado por día"
              dayCount={data.dayCount}
              describeDay={(index) => describeDay(unit, index)}
              current={{ label: texts.current, values: data.balance }}
              previous={
                data.previousBalance
                  ? { label: texts.previous, values: data.previousBalance }
                  : undefined
              }
            />
          )}
        </Card>
        {unit === 'day' ? (
          <DayStats transactions={data.current} />
        ) : (
          <SalesStats
            current={data.sales}
            previous={data.previousSales}
            comparisonLabel={`vs. ${data.comparisonName}`}
            elapsedDays={data.elapsedDays}
          />
        )}
        <Card title="Reporte de ingresos" className="min-w-0">
          <BreakdownList
            items={data.incomeByMethod}
            getLabel={(key) => getPaymentMethod(key as PaymentMethod).label}
            color="income"
            emptyText={texts.noIncome}
          />
        </Card>
        <Card title="Reporte de gastos" className="min-w-0">
          <BreakdownList
            items={data.expenses}
            getLabel={(key) => getCategory(key).label}
            color="expense"
            emptyText={texts.noExpenses}
          />
          {data.hasComparison && (
            <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
              Comparado con {data.comparisonName}.
            </p>
          )}
        </Card>
        <Card title="Forma de venta" className="min-w-0">
          <BreakdownList
            items={data.incomeByCategory}
            getLabel={(key) => getCategory(key).label}
            color="income"
            emptyText={texts.noIncome}
          />
        </Card>
        <section className="min-w-0 lg:col-span-3">
          <header className="mb-3 flex min-h-8 items-center justify-between gap-3 px-2">
            <h2 className="text-lg font-bold tracking-tight">Últimos movimientos</h2>
            <Link
              to={{ pathname: '/movimientos', search }}
              className="text-sm font-semibold text-muted hover:text-ink"
            >
              Ver todos
            </Link>
          </header>
          <div className="grid grid-cols-1 gap-2">
            {data.current.slice(0, RECENT_COUNT).map((item) => (
              <TransactionRow key={item.id} transaction={item} showDate />
            ))}
          </div>
        </section>
      </div>
    )
  }

  return (
    <>
      <PageHeader title="Resumen">
        <PeriodPicker
          period={period}
          onChange={setPeriod}
          label={periodLabel(period)}
          shift={shiftPeriod}
        />
        <NewEntryButtons className="max-lg:hidden" />
      </PageHeader>
      <LiveContent isSyncing={isSyncing}>{renderContent()}</LiveContent>
    </>
  )
}
