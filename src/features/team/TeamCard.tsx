import { Copy, LogOut, Share2, UserPlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useIsOnline } from '@/components/layout/useIsOnline'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useRestaurantName } from '@/features/restaurant/useRestaurantName'
import { useTeam } from './TeamProvider'
import {
  cancelInvite,
  createInvite,
  leaveRestaurant,
  removeMember,
  subscribeToInvites,
} from './teamService'
import { fullName, initials, isExpired, type Invite, type Member } from './types'

export function TeamCard() {
  const { restaurantId, isOwner, members, me } = useTeam()
  const showToast = useToast()
  /** Who is about to lose access, while the dialog asks for confirmation. */
  const [leaving, setLeaving] = useState<Member | null>(null)
  const isSelf = leaving !== null && leaving.id === me?.id

  function confirmLeaving(member: Member) {
    setLeaving(null)
    const write = isSelf
      ? leaveRestaurant(restaurantId, member.id)
      : removeMember(restaurantId, member.id)
    write.catch((error: unknown) => {
      console.error('Could not remove the member', error)
      showToast({ message: 'No se pudo completar. Vuelve a probar.' })
    })
  }

  return (
    <Card title="Equipo">
      <ul className="grid gap-3">
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3">
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sunken text-sm font-bold"
            >
              {initials(member)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">
                {fullName(member)}
                {member.id === me?.id && <span className="font-normal text-muted"> (tú)</span>}
              </span>
              <span className="block text-sm text-muted">
                {member.id === restaurantId ? 'Propietario' : 'Socio'}
              </span>
            </span>
            {isOwner && member.id !== restaurantId && (
              <Button
                variant="danger"
                className="px-3 text-sm"
                aria-label={`Quitar a ${fullName(member)}`}
                onClick={() => setLeaving(member)}
              >
                Quitar
              </Button>
            )}
          </li>
        ))}
      </ul>

      {isOwner ? (
        <Invites restaurantId={restaurantId} />
      ) : (
        me && (
          <Button variant="secondary" className="mt-5" onClick={() => setLeaving(me)}>
            <LogOut aria-hidden className="size-4" />
            Salir del restaurante
          </Button>
        )
      )}

      <Dialog
        isOpen={leaving !== null}
        onClose={() => setLeaving(null)}
        title={isSelf ? '¿Salir del restaurante?' : '¿Quitar del equipo?'}
      >
        {leaving && (
          <div className="grid gap-5">
            <p className="text-muted">
              {isSelf
                ? 'Dejarás de ver sus movimientos. Para volver necesitarás otra invitación.'
                : `${fullName(leaving)} ya no podrá ver ni modificar nada. Los movimientos que registró se conservan.`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setLeaving(null)}>
                Cancelar
              </Button>
              <Button variant="danger" onClick={() => confirmLeaving(leaving)}>
                {isSelf ? 'Salir' : 'Quitar'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </Card>
  )
}

const inviteLink = (code: string) => `${location.origin}/invitacion/${code}`

const expiryFormat = new Intl.DateTimeFormat('es-BO', { day: 'numeric', month: 'long' })

function Invites({ restaurantId }: { restaurantId: string }) {
  const restaurantName = useRestaurantName()
  const isOnline = useIsOnline()
  const showToast = useToast()
  const [invites, setInvites] = useState<Invite[]>([])
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => subscribeToInvites(restaurantId, setInvites), [restaurantId])

  const pending = invites.filter((invite) => !isExpired(invite))

  async function handleCreate() {
    setIsCreating(true)
    try {
      await createInvite(restaurantId, restaurantName)
    } catch (error) {
      console.error('Could not create the invite', error)
      showToast({ message: 'No se pudo crear la invitación. Vuelve a probar.' })
    } finally {
      setIsCreating(false)
    }
  }

  async function copyLink(code: string) {
    try {
      await navigator.clipboard.writeText(inviteLink(code))
      showToast({ message: 'Enlace copiado' })
    } catch (error) {
      console.error('Could not copy the link', error)
      showToast({ message: 'No se pudo copiar. Selecciona el enlace y cópialo.' })
    }
  }

  function shareLink(code: string) {
    navigator
      .share({ title: 'SaldoMesa', text: `Únete a ${restaurantName}`, url: inviteLink(code) })
      // Closing the share sheet also rejects.
      .catch(() => undefined)
  }

  function handleCancel(code: string) {
    cancelInvite(code).catch((error: unknown) => {
      console.error('Could not cancel the invite', error)
      showToast({ message: 'No se pudo cancelar la invitación. Vuelve a probar.' })
    })
  }

  return (
    <div className="mt-6 grid gap-3 border-t border-line pt-5">
      {pending.map(({ code, expiresAt }) => (
        <div key={code} className="grid gap-3 rounded-3xl bg-sunken p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Invitación pendiente</p>
              <p className="text-sm text-muted">
                Para una sola persona. Vence el {expiryFormat.format(expiresAt.toDate())}.
              </p>
            </div>
            <button
              type="button"
              aria-label="Cancelar invitación"
              onClick={() => handleCancel(code)}
              className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-line hover:text-ink"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
          <p className="text-sm break-all select-all">{inviteLink(code)}</p>
          <div className="flex flex-wrap gap-2">
            <Button className="flex-1" onClick={() => void copyLink(code)}>
              <Copy aria-hidden className="size-4" />
              Copiar enlace
            </Button>
            {'share' in navigator && (
              <Button variant="secondary" className="flex-1" onClick={() => shareLink(code)}>
                <Share2 aria-hidden className="size-4" />
                Compartir
              </Button>
            )}
          </div>
        </div>
      ))}
      <Button
        variant={pending.length > 0 ? 'secondary' : 'primary'}
        isLoading={isCreating}
        disabled={!isOnline}
        onClick={() => void handleCreate()}
      >
        <UserPlus aria-hidden className="size-4" />
        Invitar a un socio
      </Button>
      <p className="text-sm text-muted">
        Los socios pueden ver todo, registrar y modificar. Solo tú puedes eliminar movimientos.
      </p>
    </div>
  )
}
