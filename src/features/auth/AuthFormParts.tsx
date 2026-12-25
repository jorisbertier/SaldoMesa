import { Eye, EyeOff } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { signInWithGoogle } from './authService'
import { useAuthAction } from './useAuthAction'

export function AuthHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="mb-7">
      <h1 className="text-3xl font-bold tracking-[-0.035em]">{title}</h1>
      <p className="mt-2 text-muted">{children}</p>
    </header>
  )
}

export function FormError({ message }: { message: string | null }) {
  return (
    <div role="alert">
      {message && (
        <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {message}
        </p>
      )}
    </div>
  )
}

export function EmailField() {
  return (
    <Field label="Correo electrónico">
      {(props) => (
        <input
          {...props}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nombre@correo.com"
          required
        />
      )}
    </Field>
  )
}

export function PasswordField({ isNew = false }: { isNew?: boolean }) {
  const [isVisible, setIsVisible] = useState(false)
  const Icon = isVisible ? EyeOff : Eye
  return (
    <Field label="Contraseña" hint={isNew ? 'Mínimo 6 caracteres.' : undefined}>
      {({ className, ...props }) => (
        <div className="relative">
          <input
            {...props}
            className={`${className} pr-12`}
            name="password"
            type={isVisible ? 'text' : 'password'}
            autoComplete={isNew ? 'new-password' : 'current-password'}
            minLength={isNew ? 6 : undefined}
            required
          />
          <button
            type="button"
            onClick={() => setIsVisible(!isVisible)}
            aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-full text-muted hover:text-ink"
          >
            <Icon aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </Field>
  )
}

export function GoogleSignIn() {
  const { isPending, error, run } = useAuthAction()
  return (
    <div className="mt-5 grid gap-4">
      <div className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        o
      </div>
      <Button variant="secondary" isLoading={isPending} onClick={() => run(signInWithGoogle)}>
        <GoogleIcon />
        Continuar con Google
      </Button>
      <FormError message={error} />
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5">
      <path
        fill="#4285F4"
        d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2-1.9 3.2-4.7 3.2-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.3-2.6l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2V17A11 11 0 0 0 12 23Z"
      />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.2a11 11 0 0 0 0 10l3.6-2.8Z" />
      <path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.1A11 11 0 0 0 2.2 7l3.6 2.8C6.7 7.300 9.100 5.400 12 5.400Z"
      />
    </svg>
  )
}
