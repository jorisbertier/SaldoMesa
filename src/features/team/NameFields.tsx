import { Field } from '@/components/ui/Field'
import type { PersonName } from './types'

export function readName(data: FormData): PersonName {
  return {
    firstName: String(data.get('firstName')).trim(),
    lastName: String(data.get('lastName')).trim(),
  }
}

export function NameFields({ defaultValue }: { defaultValue?: PersonName | null }) {
  const shared = { maxLength: 40, pattern: '.*\\S.*', required: true }
  return (
    <div
      // Remounts with the stored name once it arrives.
      key={`${defaultValue?.firstName}/${defaultValue?.lastName}`}
      className="grid grid-cols-2 gap-3"
    >
      <Field label="Nombre">
        {(props) => (
          <input
            {...props}
            {...shared}
            name="firstName"
            autoComplete="given-name"
            title="Escribe tu nombre"
            defaultValue={defaultValue?.firstName}
          />
        )}
      </Field>
      <Field label="Apellido">
        {(props) => (
          <input
            {...props}
            {...shared}
            name="lastName"
            autoComplete="family-name"
            title="Escribe tu apellido"
            defaultValue={defaultValue?.lastName}
          />
        )}
      </Field>
    </div>
  )
}
