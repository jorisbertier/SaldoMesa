import { Trash2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useAuthors } from '@/features/team/TeamProvider'
import { cn } from '@/lib/cn'
import { dayLongLabel, isDateKey, today } from '@/lib/dates'
import { centsToInput, formatMoney, parseAmount } from '@/lib/money'
import {
  CATEGORIES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  TRANSPORTS,
  type CatalogItem,
} from './catalog'
import { parseQuantity, quantityToInput, UNITS } from './quantity'
import type {
  PaymentStatus,
  Transaction,
  TransactionInput,
  TransactionType,
  Transport,
  Unit,
} from './types'

interface TransactionFormProps {
  transaction?: Transaction
  initialType: TransactionType
  /** Read when the form opens; later changes do not move the date. */
  initialDate: string
  onSubmit: (input: TransactionInput) => void
  onDelete?: () => void
}

const TYPE_OPTIONS = [
  { value: 'income', label: 'Ingreso' },
  { value: 'expense', label: 'Egreso' },
] as const

export function TransactionForm({
  transaction,
  initialType,
  initialDate,
  onSubmit,
  onDelete,
}: TransactionFormProps) {
  const [type, setType] = useState(transaction?.type ?? initialType)
  const [amount, setAmount] = useState(transaction ? centsToInput(transaction.amountCents) : '')
  const [category, setCategory] = useState(transaction?.category ?? CATEGORIES[type][0]!.id)
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod ?? 'cash')
  // An older transaction without a status stays that way until one is chosen.
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | ''>(
    transaction ? transaction.paymentStatus : 'paid',
  )
  const [transport, setTransport] = useState<Transport | ''>(
    transaction?.transport || (transaction?.yango ? 'yango' : ''),
  )
  const [quantity, setQuantity] = useState(quantityToInput(transaction?.quantity ?? 0))
  const [quantityError, setQuantityError] = useState<string | null>(null)
  const [unit, setUnit] = useState<Unit>(transaction?.unit || 'unit')
  const [date, setDate] = useState(transaction?.date ?? initialDate)
  const [amountError, setAmountError] = useState<string | null>(null)

  const { creatorOf, editorOf } = useAuthors()
  const creator = transaction && creatorOf(transaction)
  const editor = transaction && editorOf(transaction)

  const amountCents = parseAmount(amount)

  function changeType(next: TransactionType) {
    setType(next)
    setCategory(CATEGORIES[next][0]!.id)
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (amountCents === null) {
      setAmountError('Escribe un monto mayor a cero, por ejemplo 150,50.')
      return
    }
    const form = event.currentTarget
    const isExpense = type === 'expense'
    const hasQuantity = isExpense && quantity.trim() !== ''
    const parsedQuantity = hasQuantity ? parseQuantity(quantity) : 0
    if (parsedQuantity === null) {
      setQuantityError('Escribe un número, por ejemplo 2,5.')
      form.querySelector<HTMLInputElement>('[name="quantity"]')?.focus()
      return
    }
    const data = new FormData(form)
    const textOf = (name: string) => String(data.get(name)).trim()
    onSubmit({
      type,
      amountCents,
      category,
      paymentMethod,
      quantity: parsedQuantity,
      unit: hasQuantity ? unit : '',
      phone: textOf('phone'),
      // Not asked for this type: what an older one holds is kept, not erased.
      supplier: isExpense ? textOf('supplier') : (transaction?.supplier ?? ''),
      paymentStatus: isExpense ? (transaction?.paymentStatus ?? '') : paymentStatus,
      customer: isExpense ? (transaction?.customer ?? '') : textOf('customer'),
      transport: isExpense ? (transaction?.transport ?? '') : transport,
      plate: isExpense ? (transaction?.plate ?? '') : textOf('plate').toUpperCase(),
      title: textOf('title'),
      date,
      note: textOf('note'),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <fieldset className="relative isolate grid grid-cols-2 gap-1 rounded-full bg-sunken p-1">
        <legend className="sr-only">Tipo de movimiento</legend>
        <span
          aria-hidden
          className={cn(
            'absolute inset-y-1 left-1 -z-10 w-[calc(50%-0.375rem)] rounded-full shadow-card transition duration-300 ease-out',
            type === 'expense' ? 'translate-x-[calc(100%+0.25rem)] bg-expense' : 'bg-surface',
          )}
        />
        {TYPE_OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              'grid min-h-11 cursor-pointer place-items-center rounded-full font-semibold transition duration-300 has-focus-visible:outline-2 has-focus-visible:outline-brand',
              type !== option.value && 'text-muted hover:text-ink',
              type === option.value && type === 'expense' && 'text-white',
            )}
          >
            <input
              type="radio"
              name="type"
              className="sr-only"
              checked={type === option.value}
              onChange={() => changeType(option.value)}
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      {!transaction && isDateKey(date) && date !== today() && (
        <p role="status" className="rounded-2xl bg-sunken px-4 py-3 text-sm font-medium">
          Se registrará el {dayLongLabel(date).toLowerCase()}.
        </p>
      )}

      <Field
        label="Monto (Bs)"
        error={amountError}
        hint={
          amountCents === null ? 'Ejemplo: 150,50' : `Se registrará ${formatMoney(amountCents)}`
        }
      >
        {({ className, ...props }) => (
          <input
            {...props}
            className={`${className} min-h-16 text-3xl font-bold tracking-tight`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            autoFocus
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value)
              setAmountError(null)
            }}
          />
        )}
      </Field>

      <Field label="Título (opcional)">
        {(props) => (
          <input
            {...props}
            name="title"
            maxLength={80}
            autoComplete="off"
            placeholder={type === 'income' ? 'Ej.: Almuerzo familiar' : 'Ej.: Compra de verduras'}
            defaultValue={transaction?.title}
          />
        )}
      </Field>

      <Field label="Categoría">
        {(props) => (
          <select {...props} value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORIES[type].map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        )}
      </Field>

      {type === 'expense' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cantidad (opcional)" error={quantityError}>
            {(props) => (
              <input
                {...props}
                name="quantity"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Ej.: 2,5"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value)
                  setQuantityError(null)
                }}
              />
            )}
          </Field>
          <Field label="Unidad">
            {(props) => (
              <select
                {...props}
                name="unit"
                value={unit}
                onChange={(event) => setUnit(event.target.value as Unit)}
              >
                {UNITS.map(({ id, singular }) => (
                  <option key={id} value={id}>
                    {singular.charAt(0).toUpperCase() + singular.slice(1)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
      )}

      <OptionGroup
        legend="Método de pago"
        name="paymentMethod"
        options={PAYMENT_METHODS}
        value={paymentMethod}
        onChange={setPaymentMethod}
        className="sm:grid-cols-4"
      />

      {type === 'income' && (
        <OptionGroup
          legend="Pago"
          name="paymentStatus"
          options={PAYMENT_STATUSES}
          value={paymentStatus}
          onChange={setPaymentStatus}
        />
      )}

      {type === 'income' ? (
        <Field key="customer" label="Cliente (opcional)">
          {(props) => (
            <input
              {...props}
              name="customer"
              maxLength={80}
              autoComplete="off"
              placeholder="Ej.: Juan Pérez"
              defaultValue={transaction?.customer}
            />
          )}
        </Field>
      ) : (
        <Field key="supplier" label="Proveedor (opcional)">
          {(props) => (
            <input
              {...props}
              name="supplier"
              maxLength={80}
              autoComplete="off"
              placeholder="Ej.: Distribuidora Pérez"
              defaultValue={transaction?.supplier}
            />
          )}
        </Field>
      )}

      <Field label="Teléfono (opcional)">
        {(props) => (
          <input
            {...props}
            type="tel"
            name="phone"
            maxLength={20}
            autoComplete="off"
            placeholder="Ej.: 71234567"
            defaultValue={transaction?.phone}
          />
        )}
      </Field>

      {type === 'income' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Transporte (opcional)">
            {(props) => (
              <select
                {...props}
                name="transport"
                value={transport}
                onChange={(event) => setTransport(event.target.value as Transport | '')}
              >
                <option value="">Sin indicar</option>
                {TRANSPORTS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Placa (opcional)">
            {({ className, ...props }) => (
              <input
                {...props}
                className={`${className} uppercase`}
                name="plate"
                maxLength={15}
                autoComplete="off"
                autoCapitalize="characters"
                placeholder="1234ABC"
                defaultValue={transaction?.plate}
              />
            )}
          </Field>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha">
          {(props) => (
            <input
              {...props}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              min="2000-01-01"
              max="2099-12-31"
              required
            />
          )}
        </Field>
        <Field label="Nota (opcional)">
          {(props) => (
            <input {...props} name="note" maxLength={200} defaultValue={transaction?.note} />
          )}
        </Field>
      </div>

      {creator && (
        <p className="rounded-2xl bg-sunken px-4 py-3 text-sm text-muted">
          Registrado por <strong className="font-semibold text-ink">{creator}</strong>
          {editor && (
            <>
              . Última modificación de <strong className="font-semibold text-ink">{editor}</strong>
            </>
          )}
        </p>
      )}

      {/* Stays reachable on short phones while the form scrolls. */}
      <div className="sticky bottom-0 -my-2 flex gap-2 bg-surface py-2">
        {onDelete && (
          <Button variant="danger" onClick={onDelete}>
            <Trash2 aria-hidden className="size-4" />
            Eliminar
          </Button>
        )}
        <Button
          type="submit"
          variant={type === 'expense' ? 'expense' : 'primary'}
          className="min-h-12 flex-1"
        >
          {transaction
            ? 'Guardar cambios'
            : `Registrar ${type === 'income' ? 'ingreso' : 'egreso'}`}
        </Button>
      </div>
    </form>
  )
}

interface OptionGroupProps<Id extends string> {
  legend: string
  name: string
  options: CatalogItem<Id>[]
  value: Id | ''
  onChange: (value: Id) => void
  className?: string
}

function OptionGroup<Id extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  className,
}: OptionGroupProps<Id>) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      <div className={cn('grid grid-cols-2 gap-2', className)}>
        {options.map(({ id, label, icon: Icon }) => (
          <label
            key={id}
            className={cn(
              'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl px-2 text-sm font-medium transition has-focus-visible:outline-2 has-focus-visible:outline-brand sm:min-h-16 sm:flex-col sm:gap-1',
              value === id ? 'bg-brand text-on-brand' : 'bg-sunken text-muted hover:text-ink',
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === id}
              onChange={() => onChange(id)}
            />
            <Icon aria-hidden weight="fill" className="size-5 shrink-0" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
