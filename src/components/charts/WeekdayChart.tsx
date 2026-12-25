import { cn } from '@/lib/cn'
import { weekdayName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'

/** Average sales from Monday to Sunday. Every value is printed, so no tooltip is needed. */
export function WeekdayChart({ averages }: { averages: number[] }) {
  const largest = Math.max(...averages)
  return (
    <ul className="grid gap-2.5">
      {averages.map((average, index) => {
        const isBest = average > 0 && average === largest
        return (
          <li key={index} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
            <span className={cn(isBest ? 'font-semibold' : 'text-muted')}>
              {weekdayName(index)}
            </span>
            <span className="flex items-center gap-2.5">
              {average > 0 && (
                // Leaves room for the longest amounts beside the largest bar.
                <span
                  className={cn(
                    'h-7 rounded-r-md transition-[width] duration-500 ease-out',
                    isBest ? 'bg-income' : 'bg-income/30',
                  )}
                  style={{ width: `calc((100% - 7.5rem) * ${average / largest})` }}
                />
              )}
              <span
                className={cn(
                  'text-sm whitespace-nowrap tabular-nums',
                  isBest ? 'font-semibold' : 'text-muted',
                )}
              >
                {average > 0 ? formatMoney(average) : 'Sin ventas'}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
