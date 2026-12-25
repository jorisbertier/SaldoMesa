import {
  addDays,
  addMonths,
  currentMonth,
  dayMonthLabel,
  monthEnd,
  monthLabel,
  monthName,
  monthStart,
  shortWeekdayName,
  today,
  weekdayIndex,
  weekdayName,
  weekStart,
} from './dates'

export type PeriodUnit = 'day' | 'week' | 'month'

export interface Period {
  unit: PeriodUnit
  /** Any date inside the period. */
  date: string
}

/** Both dates included. */
export interface DateRange {
  from: string
  to: string
}

export const monthRange = (month: string): DateRange => ({
  from: monthStart(month),
  to: monthEnd(month),
})

export function periodRange({ unit, date }: Period): DateRange {
  if (unit === 'day') return { from: date, to: date }
  if (unit === 'month') return monthRange(date.slice(0, 7))
  const from = weekStart(date)
  return { from, to: addDays(from, 6) }
}

export const isInRange = (date: string, { from, to }: DateRange) => date >= from && date <= to

/** First day of a month, or today in the current one, so a later switch to days makes sense. */
export const dateInMonth = (month: string) =>
  month === currentMonth() ? today() : monthStart(month)

export function shiftPeriod({ unit, date }: Period, amount: number): Period {
  if (unit === 'month') return { unit, date: dateInMonth(addMonths(date.slice(0, 7), amount)) }
  return { unit, date: addDays(date, unit === 'week' ? amount * 7 : amount) }
}

export interface Comparison {
  /** The whole previous period. */
  range: DateRange
  /** Last date that counts, so a period in progress is compared with as many days. */
  cutoff: string
  /** Reads after "vs." and "Comparado con". */
  name: string
}

export function comparePeriod(period: Period): Comparison {
  const { unit, date } = period
  const isInProgress = isInRange(today(), periodRange(period))

  if (unit === 'day') {
    // Restaurants sell by weekday: a Friday is compared with a Friday.
    const previous = addDays(date, -7)
    return {
      range: { from: previous, to: previous },
      cutoff: previous,
      name: `el ${weekdayName(weekdayIndex(date)).toLowerCase()} anterior`,
    }
  }
  if (unit === 'week') {
    const range = periodRange(shiftPeriod(period, -1))
    return isInProgress
      ? { range, cutoff: addDays(today(), -7), name: 'los mismos días de la semana anterior' }
      : { range, cutoff: range.to, name: 'la semana anterior' }
  }
  const previousMonth = addMonths(date.slice(0, 7), -1)
  const range = monthRange(previousMonth)
  const name = monthName(previousMonth).toLowerCase()
  return isInProgress
    ? { range, cutoff: `${previousMonth}-${today().slice(8)}`, name: `los mismos días de ${name}` }
    : { range, cutoff: range.to, name }
}

/** "21 – 27 dic", or "28 dic – 3 ene" across months. */
export function rangeLabel({ from, to }: DateRange) {
  const start =
    from.slice(0, 7) === to.slice(0, 7) ? String(Number(from.slice(8))) : dayMonthLabel(from)
  return `${start} – ${dayMonthLabel(to)}`
}

export function periodLabel(period: Period) {
  const { unit, date } = period
  if (unit === 'month') return monthLabel(date.slice(0, 7))
  if (unit === 'week') {
    const range = periodRange(period)
    return `${rangeLabel(range)} ${range.to.slice(0, 4)}`
  }
  if (date === today()) return `Hoy, ${dayMonthLabel(date)}`
  if (date === addDays(today(), -1)) return `Ayer, ${dayMonthLabel(date)}`
  return `${shortWeekdayName(weekdayIndex(date))} ${dayMonthLabel(date)} ${date.slice(0, 4)}`
}
