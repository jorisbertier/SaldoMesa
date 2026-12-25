import type { SubmitEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { AuthHeading, EmailField, FormError, GoogleSignIn, PasswordField } from './AuthFormParts'
import { signIn } from './authService'
import { useAuthAction } from './useAuthAction'

export function LoginPage() {
  const { isPending, error, run } = useAuthAction()

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void run(() => signIn(String(data.get('email')), String(data.get('password'))))
  }

  return (
    <>
      <AuthHeading title="Inicia sesión">Revisa cómo va la caja de tu restaurante.</AuthHeading>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <EmailField />
        <PasswordField />
        <Link
          to="/recuperar"
          className="justify-self-end text-sm font-semibold text-brand hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </Link>
        <FormError message={error} />
        <Button type="submit" isLoading={isPending}>
          Iniciar sesión
        </Button>
      </form>
      <GoogleSignIn />
      <p className="mt-8 text-center text-muted">
        ¿Aún no tienes cuenta?{' '}
        <Link to="/registro" className="font-semibold text-brand hover:underline">
          Crear cuenta
        </Link>
      </p>
    </>
  )
}
