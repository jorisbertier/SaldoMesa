import { formatMoney } from '@/lib/money'
import { ChartFrame, columnCenter, LegendItem, TooltipRow } from './ChartFrame'

interface BalanceSeries {
  label: string
  /** Running balance at the end of each day, from the first one. */
  values: number[]
}

interface BalanceChartProps {
  label: string
  current: BalanceSeries
  /** Drawn behind for comparison; leave out when there is nothing to compare. */
  previous?: BalanceSeries
  /** Length of the current period, which may not be over yet. */
  dayCount: number
  /** Names the day at a position, for the axis (empty to skip it) and the tooltip. */
  describeDay: (index: number) => { axisLabel: string; title: string }
}

/** Running balance of a period over the one before it. */
export function BalanceChart({
  label,
  current,
  previous,
  dayCount,
  describeDay,
}: BalanceChartProps) {
  // The previous period may be longer than the current one.
  const count = Math.max(dayCount, previous?.values.length ?? 0)
  const all = [0, ...current.values, ...(previous?.values ?? [])]
  const lastIndex = current.values.length - 1
  const lastValue = current.values[lastIndex]

  return (
    <ChartFrame
      label={label}
      legend={
        <>
          <LegendItem marker="h-0.5 w-4 rounded-full bg-ink">{current.label}</LegendItem>
          {previous && (
            <LegendItem marker="w-4 border-t-2 border-dashed border-muted/70">
              {previous.label}
            </LegendItem>
          )}
        </>
      }
      axisLabels={Array.from({ length: count }, (_, index) => ({
        key: String(index),
        text: describeDay(index).axisLabel,
      }))}
      above={Math.max(...all)}
      below={Math.max(...all.map((value) => -value))}
      renderTooltip={(index) => {
        const currentValue = current.values[index]
        const previousValue = previous?.values[index]
        return (
          <>
            <p className="mb-1.5 text-muted">{describeDay(index).title}</p>
            {currentValue !== undefined && (
              <TooltipRow color="bg-ink" label={current.label} value={currentValue} />
            )}
            {previous && previousValue !== undefined && (
              <TooltipRow color="bg-muted/70" label={previous.label} value={previousValue} />
            )}
            {currentValue === undefined && previousValue === undefined && <p>Sin datos todavía</p>}
          </>
        )
      }}
    >
      {({ toTop }, activeIndex) => {
        const toPoints = (values: number[]) =>
          values.map((value, index) => `${columnCenter(index, count)},${toTop(value)}`).join(' ')
        const lastX = columnCenter(lastIndex, count)
        return (
          <>
            {activeIndex !== null && (
              <div
                className="absolute inset-y-0 w-px bg-muted/50"
                style={{ left: `${columnCenter(activeIndex, count)}%` }}
              />
            )}
            <svg
              aria-hidden
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full animate-[chart-reveal_700ms_var(--ease-out)] overflow-visible"
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              {previous && (
                <polyline
                  points={toPoints(previous.values)}
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="2 6"
                  className="stroke-muted/70"
                />
              )}
              <polyline
                points={toPoints(current.values)}
                vectorEffect="non-scaling-stroke"
                className="stroke-ink"
              />
            </svg>
            {lastValue !== undefined && (
              <>
                <span
                  className="absolute size-2.5 -translate-1/2 rounded-full bg-ink ring-2 ring-surface"
                  style={{ left: `${lastX}%`, top: `${toTop(lastValue)}%` }}
                />
                {activeIndex === null && (
                  <span
                    className="absolute -mt-2.5 rounded-md bg-surface/85 px-1 text-sm font-semibold whitespace-nowrap tabular-nums"
                    style={{
                      left: `${lastX}%`,
                      top: `${toTop(lastValue)}%`,
                      transform: `translate(-${lastX}%, -100%)`,
                    }}
                  >
                    {formatMoney(lastValue)}
                  </span>
                )}
              </>
            )}
          </>
        )
      }}
    </ChartFrame>
  )
}
