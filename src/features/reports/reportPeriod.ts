import {
  addDays,
  addMonths,
  datesBetween,
  dayLongLabel,
  monthEnd,
  monthLabel,
  monthName,
  monthStart,
  shortMonthName,
  shortWeekdayName,
  weekdayIndex,
  weekStart,
} from '@/lib/dates'
import { dateInMonth, monthRange, rangeLabel, type DateRange, type Period } from '@/lib/period'

/** One bar of the chart and one row of the table. */
export interface Bucket {
  key: string
  axisLabel: string
  compactAxisLabel?: string
  fullLabel: string
  rowLabel: string
}

export interface Report {
  range: DateRange
  label: string
  buckets: Bucket[]
  /** Key of the bucket a date belongs to. */
  bucketOf: (date: string) => string
}

/** Mondays of a quarter: each week belongs to the quarter it starts in. */
function weeksOfQuarter(firstMonth: string) {
  const start = monthStart(firstMonth)
  const monday = weekStart(start) === start ? start : addDays(weekStart(start), 7)
  const end = monthEnd(addMonths(firstMonth, 2))
  return datesBetween(monday, end).filter((_, index) => index % 7 === 0)
}

function firstMonthOfQuarter(date: string) {
  const month = Number(date.slice(5, 7))
  return addMonths(date.slice(0, 7), -((month - 1) % 3))
}

/** Days of a month, weeks of a quarter or months of a year. */
export function getReport({ unit, date }: Period): Report {
  if (unit === 'day') {
    const month = date.slice(0, 7)
    const range = monthRange(month)
    return {
      range,
      label: monthLabel(month),
      bucketOf: (day) => day,
      buckets: datesBetween(range.from, range.to).map((day) => {
        const number = Number(day.slice(8))
        return {
          key: day,
          axisLabel: number === 1 || number % 5 === 0 ? String(number) : '',
          fullLabel: dayLongLabel(day),
          rowLabel: `${shortWeekdayName(weekdayIndex(day))} ${number}`,
        }
      }),
    }
  }
  if (unit === 'week') {
    const firstMonth = firstMonthOfQuarter(weekStart(date))
    const mondays = weeksOfQuarter(firstMonth)
    const lastMonth = shortMonthName(addMonths(firstMonth, 2)).toLowerCase()
    return {
      range: { from: mondays[0]!, to: addDays(mondays.at(-1)!, 6) },
      label: `${shortMonthName(firstMonth)} – ${lastMonth} ${firstMonth.slice(0, 4)}`,
      bucketOf: weekStart,
      buckets: mondays.map((monday, index) => {
        const label = rangeLabel({ from: monday, to: addDays(monday, 6) })
        const shortDate = `${Number(monday.slice(8))}/${Number(monday.slice(5, 7))}`
        return {
          key: monday,
          axisLabel: shortDate,
          compactAxisLabel: index % 3 === 0 ? shortDate : '',
          fullLabel: `Semana del ${label}`,
          rowLabel: label,
        }
      }),
    }
  }
  const year = date.slice(0, 4)
  return {
    range: { from: `${year}-01-01`, to: `${year}-12-31` },
    label: year,
    bucketOf: (day) => day.slice(0, 7),
    buckets: Array.from({ length: 12 }, (_, index) => {
      const month = addMonths(`${year}-01`, index)
      return {
        key: month,
        axisLabel: shortMonthName(month).slice(0, 3),
        compactAxisLabel: shortMonthName(month).charAt(0),
        fullLabel: monthLabel(month),
        rowLabel: monthName(month),
      }
    }),
  }
}

export function shiftReport({ unit, date }: Period, amount: number): Period {
  if (unit === 'day') return { unit, date: dateInMonth(addMonths(date.slice(0, 7), amount)) }
  if (unit === 'week') {
    const firstMonth = addMonths(firstMonthOfQuarter(weekStart(date)), amount * 3)
    return { unit, date: weeksOfQuarter(firstMonth)[0]! }
  }
  return { unit, date: dateInMonth(addMonths(date.slice(0, 7), amount * 12)) }
}
