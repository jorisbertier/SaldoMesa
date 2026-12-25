import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { AuthHeading, EmailField, FormError } from './AuthFormParts'
import { requestPasswordReset } from './authService'
import { useAuthAction } from './useAuthAction'

export function ResetPasswordPage() {
  const { isPending, error, run } = useAuthAction()
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email'))
    if (await run(() => requestPasswordReset(email))) setSentTo(email)
  }

  return (
    <>
      {sentTo ? (
        <AuthHeading title="Revisa tu correo">
          Si hay una cuenta con {sentTo}, recibirás un enlace para crear una nueva contraseña.
        </AuthHeading>
      ) : (
        <>
          <AuthHeading title="Recupera tu acceso">
            Te enviaremos un enlace para crear una nueva contraseña.
          </AuthHeading>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <EmailField />
            <FormError message={error} />
            <Button type="submit" isLoading={isPending}>
              Enviar enlace
            </Button>
          </form>
        </>
      )}
      <p className="mt-8 text-center">
        <Link to="/ingresar" className="font-semibold text-brand hover:underline">
          Volver a iniciar sesión
        </Link>
      </p>
    </>
  )
}
