import { cn } from '@/lib/cn'

interface SegmentedControlProps<Value extends string> {
  label: string
  options: { value: Value; label: string; activeClass?: string }[]
  value: Value
  onChange: (value: Value) => void
}

export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-surface p-1 shadow-card">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-10 flex-1 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition',
            option.value === value
              ? (option.activeClass ?? 'bg-brand text-on-brand')
              : 'text-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
