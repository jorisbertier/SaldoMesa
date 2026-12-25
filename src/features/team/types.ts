import type { Timestamp } from 'firebase/firestore'

export interface PersonName {
  firstName: string
  lastName: string
}

export interface Member extends PersonName {
  /** The member's account uid. */
  id: string
}

export interface Invite {
  code: string
  restaurantId: string
  restaurantName: string
  expiresAt: Timestamp
}

export const fullName = ({ firstName, lastName }: PersonName) => `${firstName} ${lastName}`.trim()

export const initials = ({ firstName, lastName }: PersonName) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()

export const isExpired = (invite: Invite) => invite.expiresAt.toMillis() <= Date.now()
