import { useId, type ReactNode } from 'react'

export const inputClass =
  'w-full min-h-12 rounded-2xl border border-transparent bg-sunken px-4 text-ink transition placeholder:text-muted hover:border-line focus:border-ink focus:bg-surface focus:outline-none aria-invalid:border-danger'

interface ControlProps {
  id: string
  className: string
  'aria-invalid': boolean | undefined
  'aria-describedby': string | undefined
}

interface FieldProps {
  label: string
  error?: string | null
  hint?: ReactNode
  children: (props: ControlProps) => ReactNode
}

/** Wires label, hint and error to a control through a render prop. */
export function Field({ label, error, hint, children }: FieldProps) {
  const id = useId()
  const message = error || hint
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        className: inputClass,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': message ? `${id}-message` : undefined,
      })}
      {message && (
        <p id={`${id}-message`} className={error ? 'text-sm text-danger' : 'text-sm text-muted'}>
          {message}
        </p>
      )}
    </div>
  )
}
