import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type SubmitEvent,
} from 'react'
import { FullPageLoader } from '@/components/ui/feedback'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useUser } from '@/features/auth/AuthProvider'
import { NameFields, readName } from './NameFields'
import {
  returnToOwnRestaurant,
  saveMemberName,
  subscribeToActiveRestaurant,
  subscribeToMember,
  subscribeToMembers,
} from './teamService'
import { fullName, type Member } from './types'

interface Team {
  restaurantId: string
  isOwner: boolean
  members: Member[]
  /** The signed-in person, once loaded. */
  me: Member | undefined
}

const TeamContext = createContext<Team | null>(null)

/** Finds which restaurant the account works in, and who else does. */
export function TeamProvider({ children }: { children: ReactNode }) {
  const { uid } = useUser()
  const showToast = useToast()
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{ restaurantId: string; members: Member[] }>()
  const [needsName, setNeedsName] = useState(false)

  useEffect(() => subscribeToActiveRestaurant(uid, setRestaurantId), [uid])

  useEffect(() => {
    if (!restaurantId) return
    return subscribeToMembers(restaurantId, (members) => setLoaded({ restaurantId, members }))
  }, [restaurantId])

  useEffect(() => {
    if (!restaurantId) return
    return subscribeToMember(restaurantId, uid, (member) => {
      const isOwner = restaurantId === uid
      setNeedsName(isOwner && member === null)
      if (isOwner || member) return
      // The person left or was removed.
      showToast({ message: 'Volviste a tu propio restaurante' })
      returnToOwnRestaurant(uid).catch((error: unknown) =>
        console.error('Could not return to the own restaurant', error),
      )
    })
  }, [restaurantId, uid, showToast])

  const team = useMemo<Team | null>(() => {
    if (!restaurantId) return null
    const members = loaded?.restaurantId === restaurantId ? loaded.members : []
    return {
      restaurantId,
      isOwner: restaurantId === uid,
      members,
      me: members.find((member) => member.id === uid),
    }
  }, [restaurantId, loaded, uid])

  if (!team) return <FullPageLoader />
  if (needsName) return <NamePrompt />
  return <TeamContext value={team}>{children}</TeamContext>
}

export function useTeam() {
  const team = use(TeamContext)
  if (!team) throw new Error('useTeam must be used inside TeamProvider')
  return team
}

interface Authored {
  createdBy?: string
  createdByName?: string
  updatedBy?: string
  updatedByName?: string
}

/** Resolves who created and last edited a record. */
export function useAuthors() {
  const { restaurantId, members } = useTeam()
  return useMemo(() => {
    const nameOf = (id: string, savedName = '') => {
      const member = members.find((item) => item.id === id)
      // The saved name covers people who are no longer in the team.
      return member ? fullName(member) : savedName
    }
    return {
      // Records without an author predate teams: only the owner could write.
      creatorOf: (item: Authored) => nameOf(item.createdBy ?? restaurantId, item.createdByName),
      editorOf: (item: Authored) =>
        item.updatedBy ? nameOf(item.updatedBy, item.updatedByName) : '',
    }
  }, [restaurantId, members])
}

/** Asks accounts without a name (Google, or older than teams) for one. */
function NamePrompt() {
  const { uid, displayName } = useUser()
  const showToast = useToast()
  const [firstName = '', ...rest] = (displayName ?? '').split(' ')

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    saveMemberName(uid, uid, readName(new FormData(event.currentTarget))).catch(
      (error: unknown) => {
        console.error('Could not save the name', error)
        showToast({ message: 'No se pudo guardar tu nombre. Vuelve a probar.' })
      },
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-7 px-5 py-10">
      <Logo />
      <header>
        <h1 className="text-3xl font-bold tracking-[-0.035em]">¿Cómo te llamas?</h1>
        <p className="mt-2 text-muted">
          Tu nombre aparecerá en los movimientos que registres, para que tu equipo sepa quién hizo
          cada uno.
        </p>
      </header>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <NameFields defaultValue={{ firstName, lastName: rest.join(' ') }} />
        <Button type="submit">Continuar</Button>
      </form>
    </main>
  )
}
