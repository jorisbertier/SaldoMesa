import { describe, expect, it } from 'vitest'
import {
  addMonths,
  boliviaTimeLabel,
  datesBetween,
  daysInMonth,
  isDateKey,
  monthEnd,
  monthStart,
  toWeeks,
} from './dates'
import { centsToInput, formatMoney, parseAmount } from './money'

describe('parseAmount', () => {
  it.each([
    ['1250', 125000],
    ['1.250,50', 125050],
    ['1,250.50', 125050],
    ['12.5', 1250],
    ['12,50', 1250],
    ['1.250', 125000],
    ['1.250.000', 125000000],
    ['Bs 80', 8000],
    ['0,05', 5],
    ['19,99', 1999],
  ])('reads %s', (input, cents) => expect(parseAmount(input)).toBe(cents))

  it.each(['', '0', '-5', 'abc', '12,3456', '1.2.3', '1..250', '12.34,56'])(
    'rejects "%s"',
    (input) => expect(parseAmount(input)).toBeNull(),
  )

  it('round-trips the editable format', () => {
    for (const cents of [5, 1999, 125000, 125050]) {
      expect(parseAmount(centsToInput(cents))).toBe(cents)
    }
  })
})

it('formats money', () => {
  expect(formatMoney(125050)).toBe('Bs\u00a01.250,50')
  expect(formatMoney(-500)).toBe('−Bs\u00a05,00')
})

it('handles month arithmetic', () => {
  expect(addMonths('2026-01', -1)).toBe('2025-12')
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(daysInMonth('2028-02')).toBe(29)
  expect(monthEnd('2026-04')).toBe('2026-04-30')
  expect(isDateKey('2026-02-30')).toBe(false)
  expect(isDateKey('2026-02-28')).toBe(true)
})

it.each([
  ['2026-06', 0, 5], // starts on a Monday
  ['2026-11', 6, 6], // starts on a Sunday
  ['2027-02', 0, 4], // 28 days from a Monday
  ['2026-12', 1, 5],
])('splits %s into weeks', (month, leadingBlanks, weekCount) => {
  const dates = datesBetween(monthStart(month), monthEnd(month))
  const weeks = toWeeks(dates)
  expect(weeks).toHaveLength(weekCount)
  expect(weeks.every((week) => week.length === 7)).toBe(true)
  expect(weeks[0]!.indexOf(dates[0]!)).toBe(leadingBlanks)
  expect(weeks.flat().filter(Boolean)).toEqual(dates)
})

it('shows the creation time in Bolivia, with the day when it differs', () => {
  // Bolivia is four hours behind UTC all year.
  expect(boliviaTimeLabel(new Date('2026-05-10T18:05:00Z'), '2026-05-10')).toBe('14:05')
  expect(boliviaTimeLabel(new Date('2026-05-11T03:30:00Z'), '2026-05-10')).toBe('23:30')
  expect(boliviaTimeLabel(new Date('2026-05-11T04:00:00Z'), '2026-05-10')).toBe('11 may, 00:00')
})
