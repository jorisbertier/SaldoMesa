import type { SubmitEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { NameFields, readName } from '@/features/team/NameFields'
import { getPendingInvite } from '@/features/team/pendingInvite'
import { AuthHeading, EmailField, FormError, GoogleSignIn, PasswordField } from './AuthFormParts'
import { register } from './authService'
import { useAuthAction } from './useAuthAction'

export function RegisterPage() {
  const { isPending, error, run } = useAuthAction()
  const invite = getPendingInvite()

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void run(() =>
      register({
        name: readName(data),
        restaurantName: invite ? null : String(data.get('restaurantName')).trim(),
        email: String(data.get('email')),
        password: String(data.get('password')),
      }),
    )
  }

  return (
    <>
      <AuthHeading title="Crea tu cuenta">
        {invite
          ? `Después podrás unirte a ${invite.restaurantName}.`
          : 'Empieza a registrar los ingresos y egresos de tu restaurante.'}
      </AuthHeading>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <NameFields />
        {!invite && (
          <Field label="Nombre del restaurante">
            {(props) => (
              <input
                {...props}
                name="restaurantName"
                autoComplete="organization"
                maxLength={80}
                pattern=".*\S.*"
                title="Escribe el nombre de tu restaurante"
                required
              />
            )}
          </Field>
        )}
        <EmailField />
        <PasswordField isNew />
        <FormError message={error} />
        <Button type="submit" isLoading={isPending}>
          Crear cuenta
        </Button>
      </form>
      <GoogleSignIn />
      <p className="mt-8 text-center text-muted">
        ¿Ya tienes cuenta?{' '}
        <Link to="/ingresar" className="font-semibold text-brand hover:underline">
          Iniciar sesión
        </Link>
      </p>
    </>
  )
}
