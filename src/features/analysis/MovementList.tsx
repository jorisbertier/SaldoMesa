import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { inputClass } from '@/components/ui/Field'
import { cn } from '@/lib/cn'
import { dayMonthLabel } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { categoryLabel } from './labels'
import type { StatementMovement } from './types'

const PAGE_SIZE = 40

/** Lowercase without accents, so "cafe" finds "Café". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export function MovementList({ movements }: { movements: StatementMovement[] }) {
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)

  const categories = useMemo(
    () => [...new Set(movements.map((item) => item.category))],
    [movements],
  )
  const visible = useMemo(() => {
    const term = normalize(search.trim())
    return movements.filter(
      (item) =>
        (category === '' || item.category === category) &&
        normalize(`${item.detail} ${item.name} ${categoryLabel(item.category)}`).includes(term),
    )
  }, [movements, category, search])

  return (
    <Card title={`Todos los movimientos del extracto (${visible.length})`}>
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <input
          type="search"
          aria-label="Buscar en el extracto"
          placeholder="Buscar por detalle o persona"
          className={inputClass}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setLimit(PAGE_SIZE)
          }}
        />
        <select
          aria-label="Filtrar por categoría"
          className={inputClass}
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setLimit(PAGE_SIZE)
          }}
        >
          <option value="">Todas las categorías</option>
          {categories.map((key) => (
            <option key={key} value={key}>
              {categoryLabel(key)}
            </option>
          ))}
        </select>
      </div>
      {visible.length === 0 ? (
        <p className="py-6 text-center text-muted">Ningún movimiento coincide.</p>
      ) : (
        <ul className="divide-y divide-line">
          {visible.slice(0, limit).map((item) => (
            <MovementRow key={item.id} movement={item} />
          ))}
        </ul>
      )}
      {visible.length > limit && (
        <Button
          variant="secondary"
          className="mt-4 w-full"
          onClick={() => setLimit((current) => current + PAGE_SIZE)}
        >
          Ver más
        </Button>
      )}
    </Card>
  )
}

export function MovementRow({ movement }: { movement: StatementMovement }) {
  const { date, time, type, amountCents, category, detail, name, reason } = movement
  const isIncome = type === 'income'
  const label = categoryLabel(category)
  const title = detail || name || label
  const extra = [`${dayMonthLabel(date)}, ${time}`, title !== label && label, title !== name && name]
  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0 wrap-anywhere">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{extra.filter(Boolean).join(' · ')}</p>
        {reason && <p className="mt-0.5 text-sm text-pending">{reason}</p>}
      </div>
      <p
        className={cn(
          'shrink-0 font-semibold tabular-nums',
          isIncome ? 'text-income' : 'text-expense',
        )}
      >
        <span className="sr-only">{isIncome ? 'Ingreso' : 'Egreso'}</span>
        <span aria-hidden>{isIncome ? '+' : '−'}</span> {formatMoney(amountCents)}
      </p>
    </li>
  )
}
