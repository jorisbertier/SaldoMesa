import { weekdayIndex } from '@/lib/dates'
import type { Transaction } from './types'

type Entry = Pick<Transaction, 'type' | 'amountCents'>

export interface Totals {
  income: number
  expense: number
  balance: number
}

export function sumTotals(transactions: Entry[]): Totals {
  let income = 0
  let expense = 0
  for (const { type, amountCents } of transactions) {
    if (type === 'income') income += amountCents
    else expense += amountCents
  }
  return { income, expense, balance: income - expense }
}

export function groupBy<T>(items: T[], getKey: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = getKey(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return groups
}

/** Percentage change, or null when there is nothing to compare against. */
export function percentChange(current: number, previous: number) {
  if (previous === 0) return null
  return Math.round(((current - previous) / Math.abs(previous)) * 100)
}

export interface BreakdownItem {
  key: string
  amountCents: number
  share: number
}

/** Totals per key, largest first, with each one's share of the whole. */
export function breakdown(
  transactions: Transaction[],
  getKey: (transaction: Transaction) => string,
): BreakdownItem[] {
  const total = transactions.reduce((sum, { amountCents }) => sum + amountCents, 0)
  return [...groupBy(transactions, getKey)]
    .map(([key, group]) => {
      const amountCents = group.reduce((sum, item) => sum + item.amountCents, 0)
      return { key, amountCents, share: amountCents / total }
    })
    .sort((a, b) => b.amountCents - a.amountCents)
}

export interface ComparedItem extends BreakdownItem {
  /** Difference in cents, or null when the key had no amount before. */
  change: number | null
}

export function compareBreakdown(
  current: BreakdownItem[],
  previous: BreakdownItem[],
): ComparedItem[] {
  const before = new Map(previous.map((item) => [item.key, item.amountCents]))
  return current.map((item) => {
    const amountBefore = before.get(item.key)
    return {
      ...item,
      change: amountBefore === undefined ? null : item.amountCents - amountBefore,
    }
  })
}

/** Balance accumulated at the end of each of the given dates. */
export function cumulativeBalance(transactions: Transaction[], dates: string[]) {
  const byDate = groupBy(transactions, (item) => item.date)
  let balance = 0
  return dates.map((date) => {
    balance += sumTotals(byDate.get(date) ?? []).balance
    return balance
  })
}

function salesByDate(transactions: Transaction[]) {
  const sales = transactions.filter((item) => item.type === 'income')
  return [...groupBy(sales, (item) => item.date)].map(([date, items]) => ({
    date,
    amountCents: sumTotals(items).income,
  }))
}

const average = (amounts: number[]) =>
  amounts.length === 0
    ? 0
    : Math.round(amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length)

export interface SalesStats {
  /** Over the days with sales, so closed days do not lower it. */
  averagePerDay: number
  best: { date: string; amountCents: number } | null
  dayCount: number
}

export function salesStats(transactions: Transaction[]): SalesStats {
  const days = salesByDate(transactions)
  return {
    averagePerDay: average(days.map((day) => day.amountCents)),
    best: days.reduce<SalesStats['best']>(
      (best, day) => (best && best.amountCents >= day.amountCents ? best : day),
      null,
    ),
    dayCount: days.length,
  }
}

/** Average sales per weekday, Monday first, over the days with sales. */
export function averageByWeekday(transactions: Transaction[]) {
  const amounts: number[][] = Array.from({ length: 7 }, () => [])
  for (const { date, amountCents } of salesByDate(transactions)) {
    amounts[weekdayIndex(date)]!.push(amountCents)
  }
  return amounts.map(average)
}
