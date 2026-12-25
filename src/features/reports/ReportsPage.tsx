import { ChartBarIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { CashFlowChart } from '@/components/charts/CashFlowChart'
import { WeekdayChart } from '@/components/charts/WeekdayChart'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { EmptyState, LiveContent, LoadError, Skeleton } from '@/components/ui/feedback'
import { PeriodPicker } from '@/components/ui/PeriodPicker'
import { averageByWeekday, groupBy, sumTotals, type Totals } from '@/features/transactions/summary'
import { usePeriod } from '@/features/transactions/usePeriod'
import { useTransactions } from '@/features/transactions/useTransactions'
import { cn } from '@/lib/cn'
import { today } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { getReport, shiftReport } from './reportPeriod'

const UNIT_LABELS = { day: 'Por día', week: 'Por semana', month: 'Por mes' }

const TEXTS = {
  day: { chart: 'Día por día', column: 'Día', unit: 'día' },
  week: { chart: 'Semana a semana', column: 'Semana', unit: 'semana' },
  month: { chart: 'Mes a mes', column: 'Mes', unit: 'mes' },
}

export function ReportsPage() {
  const [period, setPeriod] = usePeriod()
  const { unit, date } = period
  const { range, label, buckets, bucketOf } = useMemo(() => getReport({ unit, date }), [unit, date])
  const texts = TEXTS[unit]
  const { transactions, isLoading, isSyncing, hasError } = useTransactions(range.from, range.to)

  const rows = useMemo(() => {
    const byBucket = groupBy(transactions, (item) => bucketOf(item.date))
    return buckets.map((bucket) => ({ ...bucket, ...sumTotals(byBucket.get(bucket.key) ?? []) }))
  }, [transactions, buckets, bucketOf])

  const activeRows = rows.filter((row) => row.income > 0 || row.expense > 0)
  const totals = sumTotals(transactions)
  const weekdayAverages = useMemo(() => averageByWeekday(transactions), [transactions])

  function renderContent() {
    if (isLoading) return <Skeleton className="h-96" />
    if (hasError) return <LoadError />
    if (activeRows.length === 0) {
      return (
        <Card>
          <EmptyState
            icon={ChartBarIcon}
            title={`Sin datos en ${label.toLowerCase()}`}
            description="Cuando registres movimientos en este periodo, verás aquí cómo evolucionan."
          />
        </Card>
      )
    }
    return (
      <div className="grid grid-cols-1 gap-4">
        <Card title={texts.chart}>
          <CashFlowChart label={`Ingresos y egresos por ${texts.unit}, ${label}`} points={rows} />
        </Card>
        {totals.income > 0 && (
          <Card title="Qué días vendes más">
            <WeekdayChart averages={weekdayAverages} />
            <p className="mt-5 text-sm text-muted">
              Venta promedio de cada día en {label.toLowerCase()}, sin contar los días sin ventas.
            </p>
          </Card>
        )}
        <Card title="Detalle">
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full text-right whitespace-nowrap tabular-nums">
              <thead className="text-sm text-muted">
                <tr>
                  <th scope="col" className="py-2 pr-4 text-left font-semibold">
                    {texts.column}
                  </th>
                  <th scope="col" className="px-4 font-semibold">
                    Ingresos
                  </th>
                  <th scope="col" className="px-4 font-semibold">
                    Egresos
                  </th>
                  <th scope="col" className="pl-4 font-semibold">
                    Saldo
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeRows.map((row) => (
                  <TotalsRow key={row.key} label={row.rowLabel} totals={row} />
                ))}
              </tbody>
              <tfoot>
                <TotalsRow label="Total" totals={totals} isTotal />
              </tfoot>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted">
            Saldo promedio por {texts.unit} con movimientos:{' '}
            <strong className="font-semibold text-ink">
              {formatMoney(Math.round(totals.balance / activeRows.length))}
            </strong>
          </p>
        </Card>
      </div>
    )
  }

  return (
    <>
      <PageHeader title="Reportes">
        <PeriodPicker
          period={period}
          onChange={setPeriod}
          label={label}
          shift={shiftReport}
          unitLabels={UNIT_LABELS}
          isNextDisabled={range.to >= today()}
        />
      </PageHeader>
      <LiveContent isSyncing={isSyncing}>{renderContent()}</LiveContent>
    </>
  )
}

interface TotalsRowProps {
  label: string
  totals: Totals
  isTotal?: boolean
}

function TotalsRow({ label, totals, isTotal = false }: TotalsRowProps) {
  return (
    <tr className={cn('border-t', isTotal ? 'border-ink font-bold' : 'border-line')}>
      <th scope="row" className={cn('py-3 pr-4 text-left', !isTotal && 'font-medium')}>
        {label}
      </th>
      <td className="px-4">{formatMoney(totals.income)}</td>
      <td className="px-4">{formatMoney(totals.expense)}</td>
      <td className="pl-4 font-semibold">{formatMoney(totals.balance)}</td>
    </tr>
  )
}
