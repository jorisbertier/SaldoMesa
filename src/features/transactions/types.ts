import type { Timestamp } from 'firebase/firestore'

export type TransactionType = 'income' | 'expense'
export type PaymentMethod = 'cash' | 'qr' | 'card' | 'transfer'
export type Unit = 'unit' | 'kilo' | 'pound' | 'arroba' | 'bundle' | 'liter'
export type Transport = 'yango' | 'indriver' | 'private'
export type PaymentStatus = 'paid' | 'on_delivery'

export interface TransactionInput {
  type: TransactionType
  /** Empty when the category says enough. */
  title: string
  /** Integer cents: avoids floating point drift when adding amounts. */
  amountCents: number
  category: string
  paymentMethod: PaymentMethod
  /** Only asked and shown for income. Empty in transactions saved before it existed. */
  paymentStatus: PaymentStatus | ''
  /** What was bought. Only for expenses; 0 and empty when not given. */
  quantity: number
  unit: Unit | ''
  /** Optional, of the customer or the supplier. */
  phone: string
  /** Optional, only asked and shown for expenses. */
  supplier: string
  /** Customer, transport and plate: optional, only asked and shown for income. */
  customer: string
  transport: Transport | ''
  plate: string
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
  /** Free text from before `transport` existed. Still shown, no longer asked. */
  yango: string
  createdAt: Timestamp
  /** Missing in transactions saved before restaurants had teams. */
  createdBy?: string
  createdByName?: string
  updatedBy?: string
  updatedByName?: string
}
