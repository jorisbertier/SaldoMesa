import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment

const valid = () => ({
  type: 'income',
  amountCents: 1500,
  category: 'dine_in',
  paymentMethod: 'qr',
  date: '2026-05-10',
  note: '',
  createdAt: serverTimestamp(),
})

const transactionAs = (uid: string | null) => {
  const context = uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()
  return doc(context.firestore(), 'restaurants/ana/transactions/t1')
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-saldomesa-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
beforeEach(() => env.clearFirestore())
afterAll(() => env.cleanup())

describe('transactions', () => {
  it('lets the owner write, read and delete', async () => {
    const ref = transactionAs('ana')
    await assertSucceeds(setDoc(ref, valid()))
    expect((await assertSucceeds(getDoc(ref))).exists()).toBe(true)
    await assertSucceeds(deleteDoc(ref))
  })

  it('accepts a title', async () => {
    await assertSucceeds(setDoc(transactionAs('ana'), { ...valid(), title: 'Mesa 4' }))
  })

  it('accepts customer, phone, transport, plate and payment status', async () => {
    const details = { customer: 'Juan', phone: '+591 71234567', transport: 'indriver', yango: 'Carlos', plate: '1234ABC' }
    const ref = transactionAs('ana')
    await assertSucceeds(setDoc(ref, { ...valid(), ...details, paymentStatus: 'on_delivery' }))
    await assertSucceeds(deleteDoc(ref))
    await assertSucceeds(
      setDoc(ref, { ...valid(), customer: '', phone: '', transport: '', yango: '', plate: '', paymentStatus: '' }),
    )
  })

  it.each([
    { quantity: 2.5, unit: 'kilo' },
    { quantity: 0, unit: '' },
    { supplier: 'Avícola Sur', phone: '71234567' },
  ])('accepts the purchase %o', async (purchase) => {
    await assertSucceeds(setDoc(transactionAs('ana'), { ...valid(), type: 'expense', ...purchase }))
  })

  it.each(['luis', null])('blocks %s from another restaurant', async (uid) => {
    await assertFails(getDoc(transactionAs(uid)))
    await assertFails(setDoc(transactionAs(uid), valid()))
  })

  it.each([
    { amountCents: -1 },
    { amountCents: 10.5 },
    { amountCents: '100' },
    { type: 'other' },
    { date: '2026-13-01' },
    { paymentMethod: 'crypto' },
    { note: 'x'.repeat(201) },
    { title: 'x'.repeat(81) },
    { title: 5 },
    { paymentStatus: 'later' },
    { customer: 'x'.repeat(81) },
    { phone: 'x'.repeat(21) },
    { phone: 71234567 },
    { supplier: 'x'.repeat(81) },
    { supplier: 5 },
    { yango: 5 },
    { transport: 'taxi' },
    { quantity: '2' },
    { quantity: -1 },
    { quantity: 1000000 },
    { unit: 'ton' },
    { plate: 'x'.repeat(16) },
    { extra: true },
  ])('rejects invalid data %o', async (change) => {
    await assertFails(setDoc(transactionAs('ana'), { ...valid(), ...change }))
  })
})

it('validates the restaurant name', async () => {
  const ref = doc(env.authenticatedContext('ana').firestore(), 'restaurants/ana')
  await assertSucceeds(setDoc(ref, { name: 'La Casona' }))
  await assertFails(setDoc(ref, { name: '' }))
})

describe('team', () => {
  const CODE = 'a'.repeat(24)
  const DAY_MS = 24 * 60 * 60 * 1000
  const luis = { firstName: 'Luis', lastName: 'Rojas' }
  const dbAs = (uid: string) => env.authenticatedContext(uid).firestore()
  const inviteFor = (restaurantId: string, days = 7) => ({
    restaurantId,
    restaurantName: 'La Casona',
    expiresAt: Timestamp.fromMillis(Date.now() + days * DAY_MS),
  })
  const seed = (path: string, data: object) =>
    env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), path), data))
  const join = (uid: string, { deletesInvite = true } = {}) => {
    // A batch only accepts references from its own instance.
    const db = dbAs(uid)
    const batch = writeBatch(db)
    batch.set(doc(db, `restaurants/ana/members/${uid}`), { ...luis, inviteCode: CODE })
    if (deletesInvite) batch.delete(doc(db, `invites/${CODE}`))
    batch.set(doc(db, `users/${uid}`), { restaurantId: 'ana' })
    return batch.commit()
  }

  it('joins once with an invite', async () => {
    await assertSucceeds(setDoc(doc(dbAs('ana'), `invites/${CODE}`), inviteFor('ana')))
    await assertSucceeds(join('luis'))
    await assertSucceeds(getDoc(doc(dbAs('luis'), 'restaurants/ana')))
    await assertSucceeds(getDocs(collection(dbAs('luis'), 'restaurants/ana/members')))
    await assertFails(join('eva'))
  })

  it('rejects joining without a valid invite', async () => {
    await assertFails(join('luis'))
    await assertFails(setDoc(doc(dbAs('luis'), 'restaurants/ana/members/luis'), luis))
    await seed(`invites/${CODE}`, inviteFor('ana', -1))
    await assertFails(join('luis'))
    await seed(`invites/${CODE}`, inviteFor('eva'))
    await assertFails(join('luis'))
    await seed(`invites/${CODE}`, inviteFor('ana'))
    await assertFails(join('luis', { deletesInvite: false }))
  })

  it('keeps invites under the control of the owner', async () => {
    await assertFails(setDoc(doc(dbAs('luis'), `invites/${CODE}`), inviteFor('ana')))
    await assertFails(setDoc(doc(dbAs('ana'), `invites/${CODE}`), inviteFor('ana', 30)))
    await seed(`invites/${CODE}`, inviteFor('ana'))
    const invitesAs = (uid: string) =>
      query(collection(dbAs(uid), 'invites'), where('restaurantId', '==', 'ana'))
    await assertSucceeds(getDocs(invitesAs('ana')))
    await assertFails(getDocs(invitesAs('luis')))
    await assertFails(deleteDoc(doc(dbAs('luis'), `invites/${CODE}`)))
    await assertSucceeds(deleteDoc(doc(dbAs('ana'), `invites/${CODE}`)))
  })

  it('lets partners create and edit under their own name, not delete', async () => {
    await seed('restaurants/ana/members/luis', luis)
    const ref = transactionAs('luis')
    await assertFails(setDoc(ref, valid()))
    await assertFails(setDoc(ref, { ...valid(), createdBy: 'ana' }))
    await assertSucceeds(setDoc(ref, { ...valid(), createdBy: 'luis', createdByName: 'Luis' }))
    await assertSucceeds(updateDoc(ref, { amountCents: 5, updatedBy: 'luis' }))
    await assertFails(updateDoc(ref, { amountCents: 6, updatedBy: 'ana' }))
    await assertFails(updateDoc(ref, { createdBy: 'ana', updatedBy: 'luis' }))
    await assertFails(deleteDoc(ref))
    await assertSucceeds(updateDoc(transactionAs('ana'), { amountCents: 7, updatedBy: 'ana' }))
  })

  it('lets partners edit transactions saved before teams existed', async () => {
    await seed('restaurants/ana/members/luis', luis)
    await seed('restaurants/ana/transactions/t1', { ...valid(), createdAt: Timestamp.now() })
    await assertSucceeds(updateDoc(transactionAs('luis'), { amountCents: 5, updatedBy: 'luis' }))
  })

  it('cuts access when the owner removes a partner', async () => {
    await seed('restaurants/ana/members/luis', luis)
    await assertSucceeds(getDoc(transactionAs('luis')))
    await assertSucceeds(deleteDoc(doc(dbAs('ana'), 'restaurants/ana/members/luis')))
    await assertFails(getDoc(transactionAs('luis')))
    const own = await assertSucceeds(getDoc(doc(dbAs('luis'), 'restaurants/ana/members/luis')))
    expect(own.exists()).toBe(false)
  })

  it('stops partners from managing the restaurant or other people', async () => {
    await seed('restaurants/ana/members/luis', luis)
    await seed('restaurants/ana/members/eva', luis)
    await assertFails(setDoc(doc(dbAs('luis'), 'restaurants/ana'), { name: 'Otro' }))
    await assertFails(deleteDoc(doc(dbAs('luis'), 'restaurants/ana/members/eva')))
    await assertFails(
      updateDoc(doc(dbAs('luis'), 'restaurants/ana/members/eva'), { firstName: 'X' }),
    )
    await assertSucceeds(
      updateDoc(doc(dbAs('luis'), 'restaurants/ana/members/luis'), { firstName: 'Lucho' }),
    )
    await assertSucceeds(deleteDoc(doc(dbAs('luis'), 'restaurants/ana/members/luis')))
  })

  it('lets owners save their own name without an invite', async () => {
    await assertSucceeds(setDoc(doc(dbAs('ana'), 'restaurants/ana/members/ana'), luis))
  })
})
