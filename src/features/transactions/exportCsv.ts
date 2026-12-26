import { getCategory, getPaymentMethod, getPaymentStatus } from './catalog'
import type { Transaction } from './types'

function escapeCell(value: string) {
  // A leading formula character would be executed by spreadsheet apps.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

type CreatorOf = (transaction: Transaction) => string

export function toCsv(transactions: Transaction[], creatorOf: CreatorOf) {
  const rows = transactions.map((item) => [
    escapeCell(item.date),
    escapeCell(item.type === 'income' ? 'Ingreso' : 'Egreso'),
    escapeCell(item.title),
    escapeCell(getCategory(item.category).label),
    escapeCell(getPaymentMethod(item.paymentMethod).label),
    escapeCell(getPaymentStatus(item.paymentStatus)?.label ?? ''),
    escapeCell(item.customer),
    escapeCell(item.yango),
    escapeCell(item.plate),
    escapeCell(item.note),
    escapeCell(creatorOf(item)),
    (item.amountCents / 100).toFixed(2).replace('.', ','),
  ])
  const header = [
    'Fecha',
    'Tipo',
    'Título',
    'Categoría',
    'Método de pago',
    'Pago',
    'Cliente',
    'Yango',
    'Placa',
    'Nota',
    'Registrado por',
    'Monto (Bs)',
  ]
  return [header.map(escapeCell), ...rows].map((row) => row.join(';')).join('\r\n')
}

export function downloadCsv(transactions: Transaction[], creatorOf: CreatorOf, fileName: string) {
  // The byte order mark makes Excel read accents correctly.
  const blob = new Blob(['\ufeff', toCsv(transactions, creatorOf)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
