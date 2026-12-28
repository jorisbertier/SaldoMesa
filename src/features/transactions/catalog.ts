import {
  ArrowsLeftRightIcon,
  BankIcon,
  CarrotIcon,
  CheckCircleIcon,
  ConfettiIcon,
  CreditCardIcon,
  DotsThreeCircleIcon,
  FlameIcon,
  ForkKnifeIcon,
  HandCoinsIcon,
  HandbagIcon,
  LightbulbIcon,
  MegaphoneIcon,
  MoneyIcon,
  MopedIcon,
  PercentIcon,
  QrCodeIcon,
  StorefrontIcon,
  UsersIcon,
  WineIcon,
  WrenchIcon,
  type Icon,
} from '@phosphor-icons/react'
import type { PaymentMethod, PaymentStatus, Transaction, TransactionType, Transport } from './types'

export interface CatalogItem<Id extends string = string> {
  id: Id
  label: string
  icon: Icon
}

// Ids are stored in Firestore: labels may change, ids must not.
export const CATEGORIES: Record<TransactionType, CatalogItem[]> = {
  income: [
    { id: 'dine_in', label: 'Ventas en mesa', icon: ForkKnifeIcon },
    { id: 'takeaway', label: 'Para llevar', icon: HandbagIcon },
    { id: 'delivery', label: 'Delivery', icon: MopedIcon },
    { id: 'events', label: 'Eventos y catering', icon: ConfettiIcon },
    { id: 'other_income', label: 'Otros ingresos', icon: DotsThreeCircleIcon },
  ],
  expense: [
    { id: 'ingredients', label: 'Insumos', icon: CarrotIcon },
    { id: 'beverages', label: 'Bebidas', icon: WineIcon },
    { id: 'payroll', label: 'Sueldos', icon: UsersIcon },
    { id: 'rent', label: 'Alquiler', icon: StorefrontIcon },
    { id: 'utilities', label: 'Servicios básicos', icon: LightbulbIcon },
    { id: 'gas', label: 'Gas', icon: FlameIcon },
    { id: 'maintenance', label: 'Mantenimiento', icon: WrenchIcon },
    { id: 'delivery_fees', label: 'Comisiones de delivery', icon: PercentIcon },
    { id: 'marketing', label: 'Publicidad', icon: MegaphoneIcon },
    { id: 'taxes', label: 'Impuestos', icon: BankIcon },
    { id: 'other_expense', label: 'Otros egresos', icon: DotsThreeCircleIcon },
  ],
}

export const PAYMENT_METHODS: CatalogItem<PaymentMethod>[] = [
  { id: 'cash', label: 'Efectivo', icon: MoneyIcon },
  { id: 'qr', label: 'QR', icon: QrCodeIcon },
  { id: 'card', label: 'Tarjeta', icon: CreditCardIcon },
  { id: 'transfer', label: 'Transferencia', icon: ArrowsLeftRightIcon },
]

export const PAYMENT_STATUSES: CatalogItem<PaymentStatus>[] = [
  { id: 'paid', label: 'Pago contado', icon: CheckCircleIcon },
  { id: 'on_delivery', label: 'Cuenta por pagar', icon: HandCoinsIcon },
]

export const TRANSPORTS: { id: Transport; label: string }[] = [
  { id: 'yango', label: 'Yango' },
  { id: 'indriver', label: 'InDriver' },
  { id: 'private', label: 'Particular' },
]

const categoriesById = new Map(
  [...CATEGORIES.income, ...CATEGORIES.expense].map((category) => [category.id, category]),
)
const paymentMethodsById = new Map(PAYMENT_METHODS.map((method) => [method.id, method]))

export function getCategory(id: string): CatalogItem {
  return categoriesById.get(id) ?? { id, label: 'Sin categoría', icon: DotsThreeCircleIcon }
}

/** Undefined for transactions saved without a status. */
export function getPaymentStatus(id: PaymentStatus | '') {
  return PAYMENT_STATUSES.find((status) => status.id === id)
}

/** Empty when not given. Older transactions may add details about their Yango. */
export function getTransportLabel({ transport, yango }: Pick<Transaction, 'transport' | 'yango'>) {
  if (yango && (transport === '' || transport === 'yango')) return `Yango (${yango})`
  return TRANSPORTS.find(({ id }) => id === transport)?.label ?? ''
}

export function getPaymentMethod(id: PaymentMethod) {
  return paymentMethodsById.get(id) ?? PAYMENT_METHODS[0]!
}
