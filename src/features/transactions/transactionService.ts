import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Author, Transaction, TransactionInput } from './types'

const transactionsRef = (restaurantId: string) =>
  collection(db, 'restaurants', restaurantId, 'transactions')

export function subscribeToTransactions(
  restaurantId: string,
  range: { from: string; to: string },
  onData: (transactions: Transaction[], isFromCache: boolean) => void,
  onError: (error: Error) => void,
) {
  const rangeQuery = query(
    transactionsRef(restaurantId),
    where('date', '>=', range.from),
    where('date', '<=', range.to),
    orderBy('date', 'desc'),
  )
  return onSnapshot(
    rangeQuery,
    // Needed to learn when cached results have been confirmed by the server.
    { includeMetadataChanges: true },
    (snapshot) => {
      // Older transactions lack the fields added later.
      const transactions = snapshot.docs.map(
        (item) =>
          ({
            title: '',
            paymentStatus: '',
            quantity: 0,
            unit: '',
            supplier: '',
            customer: '',
            phone: '',
            transport: '',
            yango: '',
            plate: '',
            id: item.id,
            ...item.data({ serverTimestamps: 'estimate' }),
          }) as Transaction,
      )
      transactions.sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.toMillis() - a.createdAt.toMillis(),
      )
      onData(transactions, snapshot.metadata.fromCache)
    },
    onError,
  )
}

// Offline, these promises only settle once the connection is back, while the
// local cache updates at once. Callers must not block the UI waiting for them.
export function createTransaction(restaurantId: string, input: TransactionInput, author: Author) {
  return setDoc(doc(transactionsRef(restaurantId)), {
    ...input,
    createdAt: serverTimestamp(),
    createdBy: author.id,
    createdByName: author.name,
  })
}

export function updateTransaction(
  restaurantId: string,
  id: string,
  input: TransactionInput,
  author: Author,
) {
  return updateDoc(doc(transactionsRef(restaurantId), id), {
    ...input,
    updatedBy: author.id,
    updatedByName: author.name,
  })
}

export function deleteTransaction(restaurantId: string, id: string) {
  return deleteDoc(doc(transactionsRef(restaurantId), id))
}

export function restoreTransaction(restaurantId: string, { id, ...data }: Transaction) {
  return setDoc(doc(transactionsRef(restaurantId), id), data)
}
