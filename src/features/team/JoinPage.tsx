import { LinkBreakIcon } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode, type SubmitEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { EmptyState, FullPageLoader, LoadError } from '@/components/ui/feedback'
import { Logo } from '@/components/ui/Logo'
import { FormError } from '@/features/auth/AuthFormParts'
import { useAuth } from '@/features/auth/AuthProvider'
import { NameFields, readName } from './NameFields'
import { clearPendingInvite, savePendingInvite } from './pendingInvite'
import { acceptInvite, getInvite, subscribeToMember } from './teamService'
import { isExpired, type Invite, type PersonName } from './types'

type State =
  | { status: 'loading' }
  | { status: 'invalid' }
  | { status: 'error' }
  | { status: 'ready'; invite: Invite }

/** Where an invitation link lands, signed in or not. */
export function JoinPage() {
  const { code = '' } = useParams()
  const { user, isLoading } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let isCurrent = true
    getInvite(code).then(
      (invite) => {
        if (!isCurrent) return
        setState(invite && !isExpired(invite) ? { status: 'ready', invite } : { status: 'invalid' })
      },
      (error: unknown) => {
        console.error('Could not load the invite', error)
        if (isCurrent) setState({ status: 'error' })
      },
    )
    return () => {
      isCurrent = false
    }
  }, [code])

  function goHome() {
    clearPendingInvite()
    void navigate('/')
  }

  if (isLoading || state.status === 'loading') return <FullPageLoader />
  if (state.status === 'error') return <LoadError />
  if (state.status === 'invalid') {
    return (
      <Layout>
        <EmptyState
          icon={LinkBreakIcon}
          title="Esta invitación ya no sirve"
          description="Ya se usó, venció o fue cancelada. Pide un enlace nuevo a quien te invitó."
          action={<Button onClick={goHome}>Ir a SaldoMesa</Button>}
        />
      </Layout>
    )
  }

  const { invite } = state

  function authenticate(path: string) {
    savePendingInvite(invite)
    void navigate(path)
  }

  return (
    <Layout>
      <header>
        <p className="text-muted">Te invitaron a</p>
        <h1 className="mt-1 text-3xl font-bold tracking-[-0.035em] break-words">
          {invite.restaurantName}
        </h1>
        <p className="mt-3 text-muted">
          Podrás ver la caja del restaurante, registrar ingresos y egresos, y modificarlos.
        </p>
      </header>
      {!user && (
        <div className="grid gap-2">
          <Button className="min-h-12" onClick={() => authenticate('/registro')}>
            Crear cuenta
          </Button>
          <Button
            variant="secondary"
            className="min-h-12"
            onClick={() => authenticate('/ingresar')}
          >
            Ya tengo cuenta
          </Button>
        </div>
      )}
      {user && user.uid === invite.restaurantId && (
        <div className="grid gap-4">
          <p className="rounded-2xl bg-sunken px-4 py-3 text-sm font-medium">
            Este es tu propio restaurante. Envía este enlace a la persona que quieres invitar.
          </p>
          <Button onClick={goHome}>Volver</Button>
        </div>
      )}
      {user && user.uid !== invite.restaurantId && (
        <JoinForm
          invite={invite}
          uid={user.uid}
          displayName={user.displayName ?? ''}
          onDone={goHome}
        />
      )}
    </Layout>
  )
}

interface JoinFormProps {
  invite: Invite
  uid: string
  displayName: string
  onDone: () => void
}

function JoinForm({ invite, uid, displayName, onDone }: JoinFormProps) {
  const [name, setName] = useState<PersonName | null>(() => {
    const [firstName = '', ...rest] = displayName.split(' ')
    return { firstName, lastName: rest.join(' ') }
  })
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reuses the name given when the account was created.
  useEffect(() => subscribeToMember(uid, uid, (member) => member && setName(member)), [uid])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitted = readName(new FormData(event.currentTarget))
    setIsPending(true)
    setError(null)
    try {
      await acceptInvite(invite, uid, submitted)
      onDone()
    } catch (cause) {
      console.error('Could not accept the invite', cause)
      setError('No pudimos unirte. Revisa tu conexión o pide un enlace nuevo.')
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <NameFields defaultValue={name} />
      <p className="text-sm text-muted">
        Si ya registraste movimientos en tu propia cuenta, se conservan aparte: los verás de nuevo
        si sales de este restaurante.
      </p>
      <FormError message={error} />
      <Button type="submit" className="min-h-12" isLoading={isPending}>
        Unirme al restaurante
      </Button>
      <Button variant="ghost" onClick={onDone}>
        Ahora no
      </Button>
    </form>
  )
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-5 py-8">
      <Logo />
      <div className="flex flex-1 flex-col justify-center gap-7 py-10">{children}</div>
    </main>
  )
}
