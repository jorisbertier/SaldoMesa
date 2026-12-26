// Dates travel as local "YYYY-MM-DD" strings and months as "YYYY-MM",
// so a sale never changes day because of a time zone conversion.
const LOCALE = 'es-BO'

const pad = (value: number) => String(value).padStart(2, '0')

export function toDateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const today = () => toDateKey(new Date())
export const currentMonth = () => today().slice(0, 7)

/** Accepts real dates only, so not "2026-02-30". */
export function isDateKey(value: string | null): value is string {
  return value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateKey(parseKey(value)) === value
}

function parseKey(key: string) {
  const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addMonths(month: string, amount: number) {
  const date = parseKey(month)
  date.setMonth(date.getMonth() + amount)
  return toDateKey(date).slice(0, 7)
}

export function addDays(date: string, amount: number) {
  const result = parseKey(date)
  result.setDate(result.getDate() + amount)
  return toDateKey(result)
}

/** Every date between two, both included. */
export function datesBetween(from: string, to: string) {
  const dates: string[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date)
  return dates
}

export function daysInMonth(month: string) {
  const date = parseKey(month)
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}

export const monthStart = (month: string) => `${month}-01`
export const monthEnd = (month: string) => `${month}-${pad(daysInMonth(month))}`

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const monthFormat = new Intl.DateTimeFormat(LOCALE, { month: 'long' })
const shortMonthFormat = new Intl.DateTimeFormat(LOCALE, { month: 'short' })
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

export const monthName = (month: string) => capitalize(monthFormat.format(parseKey(month)))
export const monthLabel = (month: string) => `${monthName(month)} ${month.slice(0, 4)}`
export const shortMonthName = (month: string) =>
  capitalize(shortMonthFormat.format(parseKey(month)).replace('.', ''))

/** 0 for Monday to 6 for Sunday. */
export const weekdayIndex = (date: string) => (parseKey(date).getDay() + 6) % 7

const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' })
const shortWeekdayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'short' })
// 2024-01-01 was a Monday.
export const weekdayName = (index: number) =>
  capitalize(weekdayFormat.format(new Date(2024, 0, 1 + index)))

export const shortWeekdayName = (index: number) =>
  capitalize(shortWeekdayFormat.format(new Date(2024, 0, 1 + index)).replace('.', ''))

/** Monday of the week. */
export const weekStart = (date: string) => addDays(date, -weekdayIndex(date))

/** Splits consecutive dates into weeks from Monday, with null where a week has no date. */
export function toWeeks(dates: string[]) {
  const [first] = dates
  if (!first) return []
  const cells: (string | null)[] = [...Array<null>(weekdayIndex(first)).fill(null), ...dates]
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7),
  )
}

/** "24 dic" */
export const dayMonthLabel = (date: string) =>
  `${Number(date.slice(8))} ${shortMonthName(date).toLowerCase()}`

export const dayLongLabel = (date: string) => capitalize(dayFormat.format(parseKey(date)))

// Bolivian time whatever the device is set to. Sweden writes dates as "2026-05-10 14:05".
const boliviaFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/La_Paz',
  dateStyle: 'short',
  timeStyle: 'short',
})

/** Time in Bolivia, "14:05", or "11 may, 14:05" when it is not the given day. */
export function boliviaTimeLabel(moment: Date, day: string) {
  const [date = '', time = ''] = boliviaFormat.format(moment).split(' ')
  return date === day ? time : `${dayMonthLabel(date)}, ${time}`
}

export function dayLabel(date: string) {
  if (date === today()) return 'Hoy'
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (date === toDateKey(yesterday)) return 'Ayer'
  return dayLongLabel(date)
}
