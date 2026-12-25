import { useEffect, useState } from 'react'
import { useTeam } from '@/features/team/TeamProvider'
import { subscribeToRestaurant } from './restaurantService'

const DEFAULT_NAME = 'Mi restaurante'

export function useRestaurantName() {
  const { restaurantId } = useTeam()
  const [name, setName] = useState(DEFAULT_NAME)

  useEffect(
    () =>
      subscribeToRestaurant(restaurantId, (restaurant) =>
        setName(restaurant?.name ?? DEFAULT_NAME),
      ),
    [restaurantId],
  )

  return name
}
