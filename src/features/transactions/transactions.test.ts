import type { Timestamp } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { datesBetween } from '@/lib/dates'
import { getTransportLabel } from './catalog'
import { toCsv } from './exportCsv'
import { formatQuantity, parseQuantity } from './quantity'
import {
  averageByWeekday,
  breakdown,
  compareBreakdown,
  cumulativeBalance,
  percentChange,
  salesStats,
  sumTotals,
} from './summary'
import type { Transaction } from './types'

const make = (data: Partial<Transaction>): Transaction => ({
  id: 'x',
  type: 'income',
  amountCents: 100,
  category: 'dine_in',
  paymentMethod: 'cash',
  paymentStatus: '',
  quantity: 0,
  unit: '',
  supplier: '',
  customer: '',
  phone: '',
  transport: '',
  yango: '',
  plate: '',
  date: '2026-05-10',
  title: '',
  note: '',
  createdAt: {} as Timestamp,
  ...data,
})

it('sums income, expense and balance', () => {
  const totals = sumTotals([
    make({ amountCents: 1010 }),
    make({ amountCents: 2020 }),
    make({ type: 'expense', amountCents: 5000 }),
  ])
  expect(totals).toEqual({ income: 3030, expense: 5000, balance: -1970 })
})

it('computes change against a negative previous balance', () => {
  expect(percentChange(50, -100)).toBe(150)
  expect(percentChange(50, 0)).toBeNull()
})

it('sorts the breakdown by amount', () => {
  const items = breakdown(
    [make({}), make({ category: 'delivery', amountCents: 300 })],
    (item) => item.category,
  )
  expect(items).toEqual([
    { key: 'delivery', amountCents: 300, share: 0.75 },
    { key: 'dine_in', amountCents: 100, share: 0.25 },
  ])
})

it('escapes CSV cells and neutralizes formulas', () => {
  const csv = toCsv(
    [
      make({
        title: 'Mesa 4',
        note: '=1+1 "ok"; x',
        amountCents: 1950,
        paymentStatus: 'on_delivery',
        quantity: 2.5,
        unit: 'kilo',
        customer: 'Juan Pérez',
        supplier: 'Avícola Sur',
        phone: '71234567',
        transport: 'indriver',
        plate: '1234ABC',
      }),
    ],
    () => 'Ana López',
  )
  expect(csv.split('\r\n')[1]).toBe(
    `"2026-05-10";"Ingreso";"Mesa 4";"Ventas en mesa";"Efectivo";"Cuenta por pagar";2,5;"kilo";"Juan Pérez";"Avícola Sur";"71234567";"InDriver";"1234ABC";"'=1+1 ""ok""; x";"Ana López";19,50`,
  )
})

it('keeps the Yango details of older transactions', () => {
  expect(getTransportLabel({ transport: '', yango: '' })).toBe('')
  expect(getTransportLabel({ transport: 'private', yango: '' })).toBe('Particular')
  expect(getTransportLabel({ transport: '', yango: 'Carlos' })).toBe('Yango (Carlos)')
  expect(getTransportLabel({ transport: 'yango', yango: 'Carlos' })).toBe('Yango (Carlos)')
  expect(getTransportLabel({ transport: 'indriver', yango: 'Carlos' })).toBe('InDriver')
})

it('reads and writes quantities', () => {
  expect(['2', '2,5', '0.25', '1250'].map(parseQuantity)).toEqual([2, 2.5, 0.25, 1250])
  expect(['', '0', '-1', 'dos', '1,2345', '1.250,5'].map(parseQuantity)).toEqual(
    Array(6).fill(null),
  )
  expect(formatQuantity(1, 'arroba')).toBe('1 arroba')
  expect(formatQuantity(2.5, 'kilo')).toBe('2,5 kilos')
  expect(formatQuantity(12, 'unit')).toBe('12 unidades')
  expect(formatQuantity(0, '')).toBe('')
})

it('accumulates the balance day by day, below zero too', () => {
  const items = [
    make({ date: '2026-02-01', amountCents: 500 }),
    make({ date: '2026-02-03', type: 'expense', amountCents: 800 }),
    make({ date: '2026-02-28', amountCents: 1000 }),
  ]
  const balance = cumulativeBalance(items, datesBetween('2026-02-01', '2026-02-28'))
  expect(balance).toHaveLength(28)
  expect(balance.slice(0, 4)).toEqual([500, 500, -300, -300])
  expect(balance.at(-1)).toBe(700)
  expect(cumulativeBalance([], ['2026-02-01', '2026-02-02'])).toEqual([0, 0])
})

it('averages sales over the days with sales', () => {
  const stats = salesStats([
    make({ date: '2026-05-04', amountCents: 100 }),
    make({ date: '2026-05-04', amountCents: 200 }),
    make({ date: '2026-05-06', amountCents: 101 }),
    make({ date: '2026-05-07', type: 'expense', amountCents: 9000 }),
  ])
  expect(stats).toEqual({
    averagePerDay: 201,
    best: { date: '2026-05-04', amountCents: 300 },
    dayCount: 2,
  })
  expect(salesStats([])).toEqual({ averagePerDay: 0, best: null, dayCount: 0 })
})

it('averages sales by weekday, Monday first', () => {
  const averages = averageByWeekday([
    make({ date: '2026-05-04', amountCents: 100 }),
    make({ date: '2026-05-11', amountCents: 300 }),
    make({ date: '2026-05-10', amountCents: 50 }),
  ])
  expect(averages).toEqual([200, 0, 0, 0, 0, 0, 50])
})

it('compares each category with the previous period', () => {
  const amounts = (values: Record<string, number>) =>
    Object.entries(values).map(([key, amountCents]) => ({ key, amountCents, share: 0 }))
  const compared = compareBreakdown(
    amounts({ gas: 300, rent: 500, payroll: 50, taxes: 10 }),
    amounts({ gas: 100, rent: 500, payroll: 80, marketing: 40 }),
  )
  expect(compared.map(({ key, change }) => [key, change])).toEqual([
    ['gas', 200],
    ['rent', 0],
    ['payroll', -30],
    ['taxes', null],
  ])
})
