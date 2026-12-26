import { LightbulbIcon } from '@phosphor-icons/react'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { dayLongLabel, dayMonthLabel, weekdayName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { categoryLabel } from './labels'
import { MovementList, MovementRow } from './MovementList'
import type { Analysis } from './types'

export function AnalysisResult({ analysis }: { analysis: Analysis }) {
  const { income, expense, movements, unread, staff } = analysis
  const toReview = movements.filter((item) => item.category === 'review')

  return (
    <>
      <Card title={`Del ${dayMonthLabel(analysis.from)} al ${dayMonthLabel(analysis.to)}`}>
        <dl className="grid gap-4 sm:grid-cols-3">
          <Figure label="Ingresos" value={income} className="text-income" />
          <Figure label="Egresos" value={expense} className="text-expense" />
          <Figure label="Saldo del periodo" value={income - expense} />
        </dl>
        <p className="mt-4 text-sm text-muted">
          {movements.length} movimientos leídos
          {unread.length === 0 ? ', sin ninguna fila pendiente.' : '.'} Las ventas en efectivo no
          aparecen en el extracto.
        </p>
        {unread.length > 0 && (
          <details className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm">
            <summary className="cursor-pointer font-semibold text-danger">
              {unread.length} filas no se pudieron leer y no están en los totales
            </summary>
            <ul className="mt-2 grid gap-2 wrap-anywhere">
              {unread.map((text, index) => (
                <li key={index}>{text}</li>
              ))}
            </ul>
          </details>
        )}
      </Card>

      <Card title="Ideas">
        <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {analysis.ideas.map(({ title, text }) => (
            <li key={title} className="flex gap-3">
              <LightbulbIcon
                aria-hidden
                weight="fill"
                className="mt-0.5 size-5 shrink-0 text-pending"
              />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-0.5 text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card title="Lo que entró">
          <Bars
            color="bg-income"
            items={analysis.incomeByCategory.map(({ key, amountCents }) => ({
              label: categoryLabel(key),
              amountCents,
            }))}
          />
          <p className="mt-5 text-sm text-muted">
            «QR confirmado» es lo que el banco indica como QR. En «QR o transferencia» el extracto
            no lo aclara.
          </p>
        </Card>
        <Card title="En qué se gastó">
          <Bars
            color="bg-expense"
            items={analysis.expenseByCategory.map(({ key, amountCents }) => ({
              label: categoryLabel(key),
              amountCents,
            }))}
          />
        </Card>
        <Card title="Sueldos y adelantos">
          {staff.length === 0 ? (
            <p className="text-muted">No encontramos pagos de sueldo.</p>
          ) : (
            <Bars
              color="bg-expense"
              items={staff.map(({ name, amountCents, payments, isClear }) => ({
                label: name,
                amountCents,
                note: `${payments} ${payments === 1 ? 'pago' : 'pagos'}${
                  isClear ? '' : ' · Solo dice «a cuenta»: confirma si es sueldo'
                }`,
              }))}
            />
          )}
        </Card>
        <Card title="Cobros por día de la semana">
          <Bars
            color="bg-income"
            items={analysis.weekdays.map((amountCents, index) => ({
              label: weekdayName(index),
              amountCents,
            }))}
          />
          <p className="mt-5 text-sm text-muted">Promedio de los días con cobros.</p>
        </Card>
      </div>

      {toReview.length > 0 && (
        <Card title={`Por revisar (${toReview.length})`}>
          <ul className="divide-y divide-line">
            {toReview.map((item) => (
              <MovementRow key={item.id} movement={item} />
            ))}
          </ul>
        </Card>
      )}

      <Card title="Día por día">
        <div className="-mx-5 max-h-96 overflow-auto px-5 sm:mx-0 sm:px-0" tabIndex={0}>
          <table className="w-full text-right whitespace-nowrap tabular-nums">
            <thead className="sticky top-0 bg-surface text-sm text-muted">
              <tr>
                <th scope="col" className="py-2 pr-4 text-left font-semibold">
                  Día
                </th>
                <th scope="col" className="px-4 font-semibold">
                  Cobros
                </th>
                <th scope="col" className="pl-4 font-semibold">
                  Egresos
                </th>
              </tr>
            </thead>
            <tbody>
              {analysis.days.map(({ date, sales, expense: spent }) => (
                <tr key={date} className="border-t border-line">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium">
                    <span className="sm:hidden">{dayMonthLabel(date)}</span>
                    <span className="max-sm:hidden">{dayLongLabel(date)}</span>
                  </th>
                  <td className={cn('px-4', sales === 0 && 'text-muted')}>{formatMoney(sales)}</td>
                  <td className={cn('pl-4', spent === 0 && 'text-muted')}>{formatMoney(spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <MovementList movements={movements} />
    </>
  )
}

interface FigureProps {
  label: string
  value: number
  className?: string
}

function Figure({ label, value, className }: FigureProps) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cn('text-2xl font-bold tracking-tight tabular-nums', className)}>
        {formatMoney(value)}
      </dd>
    </div>
  )
}

interface BarsProps {
  color: string
  items: { label: string; amountCents: number; note?: string }[]
}

function Bars({ color, items }: BarsProps) {
  const largest = Math.max(1, ...items.map((item) => item.amountCents))
  return (
    <ul className="grid gap-4">
      {items.map(({ label, amountCents, note }) => (
        <li key={label}>
          <div className="flex justify-between gap-3">
            <span className="min-w-0 wrap-anywhere">{label}</span>
            <strong className="shrink-0 font-semibold tabular-nums">
              {formatMoney(amountCents)}
            </strong>
          </div>
          {note && <p className="text-sm text-muted">{note}</p>}
          <div
            aria-hidden
            className={cn('mt-1.5 h-2 rounded-r', color)}
            style={{ width: `${(amountCents / largest) * 100}%` }}
          />
        </li>
      ))}
    </ul>
  )
}
