import { useState } from 'react'
import { getAuthErrorMessage } from './authService'

/** Tracks pending and error state around an auth call. */
export function useAuthAction() {
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<unknown>) {
    setIsPending(true)
    setError(null)
    try {
      await action()
      return true
    } catch (cause) {
      setError(getAuthErrorMessage(cause))
      return false
    } finally {
      setIsPending(false)
    }
  }

  return { isPending, error, run }
}
