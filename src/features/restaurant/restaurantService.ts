import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

export interface Restaurant {
  name: string
}

const restaurantRef = (ownerId: string) => doc(db, 'restaurants', ownerId)

export const saveRestaurantName = (ownerId: string, name: string) =>
  setDoc(restaurantRef(ownerId), { name })

export function subscribeToRestaurant(
  ownerId: string,
  onData: (restaurant: Restaurant | null) => void,
) {
  return onSnapshot(
    restaurantRef(ownerId),
    (snapshot) => onData((snapshot.data() as Restaurant | undefined) ?? null),
    (error) => console.error('Restaurant subscription failed', error),
  )
}
