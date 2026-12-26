/** Result of `analyze` in python/analysis.py. Amounts are integer cents. */
export interface Analysis {
  from: string
  to: string
  income: number
  expense: number
  sales: number
  incomeByCategory: CategoryTotal[]
  expenseByCategory: CategoryTotal[]
  staff: StaffTotal[]
  days: { date: string; sales: number; expense: number }[]
  /** Average sales from Monday to Sunday. */
  weekdays: number[]
  ideas: { title: string; text: string }[]
  /** Rows of the PDF that could not be understood. */
  unread: string[]
  movements: StatementMovement[]
}

export interface CategoryTotal {
  key: string
  amountCents: number
}

export interface StaffTotal {
  name: string
  amountCents: number
  payments: number
  /** False when the details never say it is a salary. */
  isClear: boolean
}

export interface StatementMovement {
  id: string
  date: string
  time: string
  type: 'income' | 'expense'
  amountCents: number
  category: string
  detail: string
  name: string
  /** Why it needs a look, or empty. */
  reason: string
}

export type WorkerMessage =
  | { type: 'ready' }
  | { type: 'done'; analysis: Analysis }
  | { type: 'error'; message: string }
