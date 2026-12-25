const STORAGE_KEY = 'saldomesa:pending-invite'

interface PendingInvite {
  code: string
  restaurantName: string
}

/** Remembers the invite while its guest signs in or creates an account. */
export const savePendingInvite = ({ code, restaurantName }: PendingInvite) =>
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ code, restaurantName }))

export function getPendingInvite() {
  const stored = sessionStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as PendingInvite) : null
}

export const clearPendingInvite = () => sessionStorage.removeItem(STORAGE_KEY)
