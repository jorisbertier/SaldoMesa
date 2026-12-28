import type { Unit } from './types'

// Ids are stored in Firestore: labels may change, ids must not.
export const UNITS: { id: Unit; singular: string; plural: string }[] = [
  { id: 'unit', singular: 'unidad', plural: 'unidades' },
  { id: 'kilo', singular: 'kilo', plural: 'kilos' },
  { id: 'pound', singular: 'libra', plural: 'libras' },
  { id: 'arroba', singular: 'arroba', plural: 'arrobas' },
  { id: 'bundle', singular: 'amarro', plural: 'amarros' },
  { id: 'liter', singular: 'litro', plural: 'litros' },
]

const numberFormat = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 3 })

/** "2,5 kilos", or empty when no quantity was given. */
export function formatQuantity(quantity: number, unitId: Unit | '') {
  const unit = UNITS.find(({ id }) => id === unitId)
  if (!unit || quantity <= 0) return ''
  return `${numberFormat.format(quantity)} ${quantity === 1 ? unit.singular : unit.plural}`
}

/** Reads "2", "2,5" or "0.25". Returns null when the text is not a positive quantity. */
export function parseQuantity(input: string) {
  const text = input.trim()
  if (!/^\d{1,6}([.,]\d{1,3})?$/.test(text)) return null
  return Number(text.replace(',', '.')) || null
}

export const quantityToInput = (quantity: number) =>
  quantity > 0 ? String(quantity).replace('.', ',') : ''
