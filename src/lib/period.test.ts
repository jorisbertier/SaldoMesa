import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getReport, shiftReport } from '@/features/reports/reportPeriod'
import { comparePeriod, periodLabel, periodRange, shiftPeriod } from './period'

// A Thursday.
beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 24, 12) }))
afterEach(() => void vi.useRealTimers())

it('finds the range of each unit, with weeks from Monday to Sunday', () => {
  const date = '2026-12-31'
  expect(periodRange({ unit: 'day', date })).toEqual({ from: date, to: date })
  expect(periodRange({ unit: 'week', date })).toEqual({ from: '2026-12-28', to: '2027-01-03' })
  expect(periodRange({ unit: 'month', date })).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  expect(periodRange({ unit: 'week', date: '2026-12-27' }).from).toBe('2026-12-21')
})

it('moves between periods', () => {
  expect(shiftPeriod({ unit: 'day', date: '2026-03-01' }, -1).date).toBe('2026-02-28')
  expect(shiftPeriod({ unit: 'week', date: '2026-12-31' }, 1).date).toBe('2027-01-07')
  expect(shiftPeriod({ unit: 'month', date: '2026-10-31' }, 1).date).toBe('2026-11-01')
  // Back in the current month, days start from today.
  expect(shiftPeriod({ unit: 'month', date: '2026-11-01' }, 1).date).toBe('2026-12-24')
})

it('compares periods in progress with as many days', () => {
  expect(comparePeriod({ unit: 'month', date: '2026-12-24' })).toEqual({
    range: { from: '2026-11-01', to: '2026-11-30' },
    cutoff: '2026-11-24',
    name: 'los mismos días de noviembre',
  })
  expect(comparePeriod({ unit: 'week', date: '2026-12-24' })).toMatchObject({
    range: { from: '2026-12-14', to: '2026-12-20' },
    cutoff: '2026-12-17',
  })
  expect(comparePeriod({ unit: 'week', date: '2026-12-10' }).cutoff).toBe('2026-12-06')
  expect(comparePeriod({ unit: 'day', date: '2026-12-24' })).toMatchObject({
    cutoff: '2026-12-17',
    name: 'el jueves anterior',
  })
})

it('names periods', () => {
  expect(periodLabel({ unit: 'day', date: '2026-12-24' })).toBe('Hoy, 24 dic')
  expect(periodLabel({ unit: 'week', date: '2026-12-24' })).toBe('21 – 27 dic 2026')
  expect(periodLabel({ unit: 'week', date: '2026-12-31' })).toBe('28 dic – 3 ene 2027')
  expect(periodLabel({ unit: 'month', date: '2026-12-24' })).toBe('Diciembre 2026')
})

it('puts every week of the year in exactly one quarter', () => {
  const weeks = ['2026-01-05', '2026-04-06', '2026-07-06', '2026-10-05'].flatMap((date) =>
    getReport({ unit: 'week', date }).buckets.map((bucket) => bucket.key),
  )
  expect(weeks).toHaveLength(52)
  expect(new Set(weeks).size).toBe(52)
  expect([weeks[0], weeks.at(-1)]).toEqual(['2026-01-05', '2026-12-28'])
  // October 1st 2026 falls in a week that starts in September.
  const report = getReport({ unit: 'week', date: '2026-10-01' })
  expect(report.buckets.some((bucket) => bucket.key === report.bucketOf('2026-10-01'))).toBe(true)
})

it('moves reports by month, quarter and year', () => {
  expect(shiftReport({ unit: 'day', date: '2026-12-24' }, -1).date).toBe('2026-11-01')
  expect(shiftReport({ unit: 'week', date: '2026-12-24' }, -1).date).toBe('2026-07-06')
  expect(getReport(shiftReport({ unit: 'month', date: '2026-12-24' }, -1)).label).toBe('2025')
})
