import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useUser } from '@/features/auth/AuthProvider'
import { useTeam } from '@/features/team/TeamProvider'
import { fullName } from '@/features/team/types'
import { today } from '@/lib/dates'
import { TransactionForm } from './TransactionForm'
import {
  createTransaction,
  deleteTransaction,
  restoreTransaction,
  updateTransaction,
} from './transactionService'
import type { Transaction, TransactionInput, TransactionType } from './types'
import { usePeriod } from './usePeriod'

interface TransactionEditor {
  openNew: (type?: TransactionType) => void
  openExisting: (transaction: Transaction) => void
}

interface EditorState {
  isOpen: boolean
  /** Changes on every opening so the form always starts fresh. */
  session: number
  type: TransactionType
  transaction?: Transaction
}

/** Pages that can show a single day. Reports by day show a whole month instead. */
const DAY_PAGES = ['/', '/movimientos']

const EditorContext = createContext<TransactionEditor | null>(null)

export function TransactionEditorProvider({ children }: { children: ReactNode }) {
  const { uid } = useUser()
  const { restaurantId, isOwner, me } = useTeam()
  const author = { id: uid, name: me ? fullName(me) : '' }
  const showToast = useToast()
  const [period] = usePeriod()
  const { pathname } = useLocation()
  const defaultDate = period.unit === 'day' && DAY_PAGES.includes(pathname) ? period.date : today()
  const [state, setState] = useState<EditorState>({ isOpen: false, session: 0, type: 'income' })

  const editor = useMemo<TransactionEditor>(
    () => ({
      openNew: (type = 'income') =>
        setState(({ session }) => ({ isOpen: true, session: session + 1, type })),
      openExisting: (transaction) =>
        setState(({ session }) => ({
          isOpen: true,
          session: session + 1,
          type: transaction.type,
          transaction,
        })),
    }),
    [],
  )
  const close = useCallback(() => setState((previous) => ({ ...previous, isOpen: false })), [])

  // Writes hit the local cache at once, so the UI moves on and only reports failures.
  function reportFailure(write: Promise<void>) {
    write.catch((error: unknown) => {
      console.error('Transaction write failed', error)
      showToast({ message: 'No se pudo guardar el cambio. Vuelve a probar.' })
    })
  }

  const { transaction } = state

  function handleSubmit(input: TransactionInput) {
    close()
    if (transaction) {
      showToast({ message: 'Cambios guardados' })
      reportFailure(updateTransaction(restaurantId, transaction.id, input, author))
    } else {
      showToast({ message: input.type === 'income' ? 'Ingreso registrado' : 'Egreso registrado' })
      reportFailure(createTransaction(restaurantId, input, author))
    }
  }

  function handleDelete(deleted: Transaction) {
    close()
    showToast({
      message: 'Movimiento eliminado',
      action: {
        label: 'Deshacer',
        onClick: () => reportFailure(restoreTransaction(restaurantId, deleted)),
      },
    })
    reportFailure(deleteTransaction(restaurantId, deleted.id))
  }

  return (
    <EditorContext value={editor}>
      {children}
      <Dialog
        isOpen={state.isOpen}
        onClose={close}
        title={transaction ? 'Editar movimiento' : 'Nuevo movimiento'}
      >
        {state.session > 0 && (
          <TransactionForm
            key={state.session}
            transaction={transaction}
            initialType={state.type}
            initialDate={defaultDate}
            onSubmit={handleSubmit}
            onDelete={transaction && isOwner ? () => handleDelete(transaction) : undefined}
          />
        )}
      </Dialog>
    </EditorContext>
  )
}

export function useTransactionEditor() {
  const editor = use(EditorContext)
  if (!editor) throw new Error('useTransactionEditor must be used inside its provider')
  return editor
}
