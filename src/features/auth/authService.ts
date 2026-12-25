import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { saveRestaurantName } from '@/features/restaurant/restaurantService'
import { saveMemberName } from '@/features/team/teamService'
import type { PersonName } from '@/features/team/types'
import { auth } from '@/lib/firebase'

export const signIn = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password)

interface Registration {
  name: PersonName
  /** Missing for guests, who join an existing restaurant. */
  restaurantName: string | null
  email: string
  password: string
}

export async function register({ name, restaurantName, email, password }: Registration) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  // The account already exists here: failed saves are recoverable inside the app.
  Promise.all([
    saveMemberName(user.uid, user.uid, name),
    restaurantName && saveRestaurantName(user.uid, restaurantName),
  ]).catch((error: unknown) => console.error('Could not save the names', error))
}

export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())
export const requestPasswordReset = (email: string) => sendPasswordResetEmail(auth, email)
export const signOut = () => firebaseSignOut(auth)

const ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'El correo o la contraseña no son correctos.',
  'auth/user-not-found': 'El correo o la contraseña no son correctos.',
  'auth/wrong-password': 'El correo o la contraseña no son correctos.',
  'auth/invalid-email': 'Escribe un correo válido.',
  'auth/email-already-in-use': 'Ya existe una cuenta con este correo. Inicia sesión.',
  'auth/weak-password': 'Usa una contraseña de al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  'auth/network-request-failed': 'No hay conexión. Revisa tu internet y vuelve a probar.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permítela y vuelve a probar.',
  'auth/operation-not-allowed': 'Este método de acceso no está habilitado en Firebase.',
  'auth/user-disabled': 'Esta cuenta está deshabilitada.',
}

const SILENT_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

/** Spanish message for an auth failure, or null when the user just cancelled. */
export function getAuthErrorMessage(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : ''
  if (SILENT_CODES.has(code)) return null
  return ERROR_MESSAGES[code] ?? 'No pudimos completar la acción. Vuelve a probar.'
}
