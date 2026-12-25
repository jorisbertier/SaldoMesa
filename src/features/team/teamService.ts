import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Invite, Member, PersonName } from './types'

const nameOrder = new Intl.Collator('es')
const INVITE_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000
// 32 characters, so every random byte maps to one without bias.
const CODE_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

// Points to the restaurant the account works in. Without one, it is its own.
const userRef = (uid: string) => doc(db, 'users', uid)
const membersRef = (restaurantId: string) => collection(db, 'restaurants', restaurantId, 'members')
const memberRef = (restaurantId: string, uid: string) => doc(membersRef(restaurantId), uid)
const inviteRef = (code: string) => doc(db, 'invites', code)

export function subscribeToActiveRestaurant(uid: string, onData: (restaurantId: string) => void) {
  return onSnapshot(
    userRef(uid),
    (snapshot) => onData((snapshot.data()?.restaurantId as string | undefined) ?? uid),
    (error) => {
      console.error('Active restaurant subscription failed', error)
      onData(uid)
    },
  )
}

export function subscribeToMembers(restaurantId: string, onData: (members: Member[]) => void) {
  return onSnapshot(
    membersRef(restaurantId),
    (snapshot) => {
      const members = snapshot.docs.map((item) => {
        const { firstName, lastName } = item.data() as PersonName
        return { id: item.id, firstName, lastName }
      })
      const rank = (member: Member) => (member.id === restaurantId ? 0 : 1)
      onData(
        members.sort((a, b) => rank(a) - rank(b) || nameOrder.compare(a.firstName, b.firstName)),
      )
    },
    (error) => console.error('Members subscription failed', error),
  )
}

/** Reports the member's stored name, or null once the server confirms there is none. */
export function subscribeToMember(
  restaurantId: string,
  uid: string,
  onData: (member: PersonName | null) => void,
) {
  return onSnapshot(
    memberRef(restaurantId, uid),
    // Needed to tell "missing from the cache" from "missing on the server".
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.exists()) onData(snapshot.data() as PersonName)
      else if (!snapshot.metadata.fromCache) onData(null)
    },
    (error) => console.error('Member subscription failed', error),
  )
}

export const saveMemberName = (
  restaurantId: string,
  uid: string,
  { firstName, lastName }: PersonName,
) => setDoc(memberRef(restaurantId, uid), { firstName, lastName }, { merge: true })

export const returnToOwnRestaurant = (uid: string) => setDoc(userRef(uid), { restaurantId: uid })

export const removeMember = (restaurantId: string, uid: string) =>
  deleteDoc(memberRef(restaurantId, uid))

export function leaveRestaurant(restaurantId: string, uid: string) {
  const batch = writeBatch(db)
  batch.delete(memberRef(restaurantId, uid))
  batch.set(userRef(uid), { restaurantId: uid })
  return batch.commit()
}

export function createInvite(restaurantId: string, restaurantName: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  const code = Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('')
  return setDoc(inviteRef(code), {
    restaurantId,
    restaurantName,
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_DAYS * DAY_MS),
  })
}

export const cancelInvite = (code: string) => deleteDoc(inviteRef(code))

export function subscribeToInvites(restaurantId: string, onData: (invites: Invite[]) => void) {
  return onSnapshot(
    query(collection(db, 'invites'), where('restaurantId', '==', restaurantId)),
    (snapshot) =>
      onData(snapshot.docs.map((item) => ({ code: item.id, ...item.data() }) as Invite)),
    (error) => console.error('Invites subscription failed', error),
  )
}

export async function getInvite(code: string) {
  const snapshot = await getDoc(inviteRef(code))
  return snapshot.exists() ? ({ code, ...snapshot.data() } as Invite) : null
}

/** Joins the restaurant and uses up the invite in one step. Needs a connection. */
export function acceptInvite(
  { code, restaurantId }: Invite,
  uid: string,
  { firstName, lastName }: PersonName,
) {
  return runTransaction(db, async (transaction) => {
    const member = await transaction.get(memberRef(restaurantId, uid))
    if (!member.exists()) {
      transaction.set(member.ref, { firstName, lastName, inviteCode: code })
      transaction.delete(inviteRef(code))
    }
    transaction.set(userRef(uid), { restaurantId })
  })
}
