import { cn } from '@/lib/cn'
import { formatCompact } from '@/lib/money'
import { ChartFrame, LegendItem, TooltipRow } from './ChartFrame'

export interface CashFlowPoint {
  key: string
  /** Axis label; leave empty to skip it. */
  axisLabel: string
  /** Replaces the axis label on phones, where long ones would collide. */
  compactAxisLabel?: string
  fullLabel: string
  income: number
  expense: number
}

interface CashFlowChartProps {
  points: CashFlowPoint[]
  label: string
  /** Point the page is about; the others are dimmed as context. */
  highlightedKey?: string
}

/** Income rises above the zero line and expenses hang below, on one shared scale. */
export function CashFlowChart({ points, label, highlightedKey }: CashFlowChartProps) {
  return (
    <ChartFrame
      label={label}
      legend={
        <>
          <LegendItem marker="size-3 rounded-sm bg-income">Ingresos</LegendItem>
          <LegendItem marker="size-3 rounded-sm bg-expense">Egresos</LegendItem>
        </>
      }
      axisLabels={points.map(({ key, axisLabel, compactAxisLabel }) => ({
        key,
        text: axisLabel,
        compactText: compactAxisLabel,
      }))}
      above={Math.max(...points.map((point) => point.income))}
      below={Math.max(...points.map((point) => point.expense))}
      // Expenses are amounts too, not negative numbers.
      formatTick={(value) => formatCompact(Math.abs(value))}
      renderTooltip={(index) => {
        const { fullLabel, income, expense } = points[index]!
        return (
          <>
            <p className="mb-1.5 text-muted">{fullLabel}</p>
            <TooltipRow color="bg-income" label="Ingresos" value={income} />
            <TooltipRow color="bg-expense" label="Egresos" value={expense} />
            <div className="mt-1.5 border-t border-line pt-1.5">
              <TooltipRow color="bg-ink" label="Saldo" value={income - expense} />
            </div>
          </>
        )
      }}
    >
      {({ toTop, toSize }, activeIndex) => (
        <div className="absolute inset-0 flex">
          {points.map(({ key, income, expense }, index) => (
            <div
              key={key}
              className={cn(
                'relative flex-1 transition-opacity duration-150',
                (activeIndex === null
                  ? highlightedKey !== undefined && highlightedKey !== key
                  : activeIndex !== index) && 'opacity-40',
              )}
            >
              <Bar
                className="rounded-t bg-income"
                size={toSize(income)}
                bottom={`${100 - toTop(0)}%`}
              />
              <Bar
                className="rounded-b bg-expense"
                size={toSize(expense)}
                top={`calc(${toTop(0)}% + 1px)`}
              />
            </div>
          ))}
        </div>
      )}
    </ChartFrame>
  )
}

interface BarProps {
  className: string
  size: number
  top?: string
  bottom?: string
}

function Bar({ className, size, top, bottom }: BarProps) {
  return (
    <div
      className={cn(
        'absolute left-1/2 w-[70%] max-w-6 -translate-x-1/2 transition-[height] duration-500 ease-out',
        className,
      )}
      style={{ height: `${size}%`, top, bottom }}
    />
  )
}
