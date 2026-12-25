import { useEffect, useState } from 'react'
import { useIsOnline } from '@/components/layout/useIsOnline'
import { useTeam } from '@/features/team/TeamProvider'
import { subscribeToTransactions } from './transactionService'
import type { Transaction } from './types'

interface State {
  rangeKey: string
  transactions: Transaction[]
  isFromCache: boolean
  hasError: boolean
}

/** Live transactions between two dates, both included. */
export function useTransactions(from: string, to: string) {
  const { restaurantId } = useTeam()
  const isOnline = useIsOnline()
  const rangeKey = `${restaurantId}/${from}/${to}`
  const [state, setState] = useState<State>()

  useEffect(
    () =>
      subscribeToTransactions(
        restaurantId,
        { from, to },
        (transactions, isFromCache) =>
          setState({ rangeKey, transactions, isFromCache, hasError: false }),
        (error) => {
          console.error('Transactions subscription failed', error)
          setState({ rangeKey, transactions: [], isFromCache: false, hasError: true })
        },
      ),
    [restaurantId, from, to, rangeKey],
  )

  const isCurrent = state?.rangeKey === rangeKey
  // The cache may hold only part of the range, so its totals are provisional.
  const isSyncing = isCurrent && state.isFromCache && isOnline
  return {
    transactions: isCurrent ? state.transactions : [],
    isLoading: !isCurrent || (isSyncing && state.transactions.length === 0),
    isSyncing,
    hasError: isCurrent && state.hasError,
  }
}
