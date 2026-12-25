import type { Timestamp } from 'firebase/firestore'

export type TransactionType = 'income' | 'expense'
export type PaymentMethod = 'cash' | 'qr' | 'card' | 'transfer'

export interface TransactionInput {
  type: TransactionType
  /** Empty when the category says enough. */
  title: string
  /** Integer cents: avoids floating point drift when adding amounts. */
  amountCents: number
  category: string
  paymentMethod: PaymentMethod
  /** Local date, "YYYY-MM-DD". */
  date: string
  note: string
}

export interface Author {
  id: string
  name: string
}

export interface Transaction extends TransactionInput {
  id: string
  createdAt: Timestamp
  /** Missing in transactions saved before restaurants had teams. */
  createdBy?: string
  createdByName?: string
  updatedBy?: string
  updatedByName?: string
}
