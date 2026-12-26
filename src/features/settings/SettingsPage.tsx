import { FileMagnifyingGlassIcon } from '@phosphor-icons/react'
import { ChevronRight, LogOut } from 'lucide-react'
import type { SubmitEvent } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { useUser } from '@/features/auth/AuthProvider'
import { signOut } from '@/features/auth/authService'
import { saveRestaurantName } from '@/features/restaurant/restaurantService'
import { useRestaurantName } from '@/features/restaurant/useRestaurantName'
import { NameFields, readName } from '@/features/team/NameFields'
import { TeamCard } from '@/features/team/TeamCard'
import { useTeam } from '@/features/team/TeamProvider'
import { saveMemberName } from '@/features/team/teamService'

export function SettingsPage() {
  const { uid, email } = useUser()
  const { restaurantId, isOwner, me } = useTeam()
  const restaurantName = useRestaurantName()
  const showToast = useToast()

  function save(write: Promise<void>) {
    showToast({ message: 'Nombre guardado' })
    write.catch((error: unknown) => {
      console.error('Could not save the name', error)
      showToast({ message: 'No se pudo guardar el nombre. Vuelve a probar.' })
    })
  }

  function handleRestaurantSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    save(saveRestaurantName(restaurantId, name))
  }

  function handleNameSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    save(saveMemberName(restaurantId, uid, readName(new FormData(event.currentTarget))))
  }

  return (
    <>
      <PageHeader title="Ajustes" />
      <div className="grid max-w-xl gap-4">
        {/* The phone bar has no room for this section; the sidebar already shows it. */}
        <Link
          to="/analizar"
          className="flex items-center gap-4 rounded-3xl bg-surface p-5 shadow-card transition hover:bg-sunken active:scale-[0.99] lg:hidden"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sunken">
            <FileMagnifyingGlassIcon aria-hidden weight="fill" className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Analizar extracto</span>
            <span className="block text-sm text-muted">Lee el PDF de tu cuenta Altoke</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
        </Link>
        <TeamCard />
        <Card title="Tu nombre">
          <form onSubmit={handleNameSubmit} className="grid gap-4">
            <NameFields defaultValue={me} />
            <Button type="submit" className="justify-self-start">
              Guardar tu nombre
            </Button>
          </form>
        </Card>
        {isOwner && (
          <Card title="Restaurante">
            <form onSubmit={handleRestaurantSubmit} className="grid gap-4">
              <Field label="Nombre del restaurante">
                {(props) => (
                  <input
                    {...props}
                    // Remounts with the stored value once it arrives.
                    key={restaurantName}
                    name="name"
                    defaultValue={restaurantName}
                    maxLength={80}
                    pattern=".*\S.*"
                    title="Escribe el nombre de tu restaurante"
                    required
                  />
                )}
              </Field>
              <Button type="submit" className="justify-self-start">
                Guardar nombre
              </Button>
            </form>
          </Card>
        )}
        <Card title="Cuenta">
          <p className="mb-4 break-words text-muted">{email}</p>
          <Button variant="secondary" onClick={() => void signOut()}>
            <LogOut aria-hidden className="size-4" />
            Cerrar sesión
          </Button>
        </Card>
      </div>
    </>
  )
}
