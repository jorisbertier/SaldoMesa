import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'

interface StepperProps {
  label: string
  previousLabel: string
  nextLabel: string
  onPrevious: () => void
  onNext: () => void
  isNextDisabled?: boolean
  /** Date the calendar opens on. */
  date: string
  onPickDate: (date: string) => void
}

const arrowClass =
  'grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-sunken hover:text-ink disabled:opacity-30'

/** Previous / next control for a period, with a calendar behind its label. */
export function Stepper(props: StepperProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="flex w-full items-center justify-between rounded-full bg-surface p-1 shadow-card sm:w-auto">
      <button
        type="button"
        className={arrowClass}
        aria-label={props.previousLabel}
        onClick={props.onPrevious}
      >
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <div className="relative">
        <button
          type="button"
          onClick={() => inputRef.current?.showPicker()}
          className="flex min-h-11 min-w-46 items-center justify-center gap-2 rounded-full px-3 font-semibold whitespace-nowrap transition hover:bg-sunken"
        >
          <CalendarDays aria-hidden className="size-4 text-muted" />
          <span aria-live="polite">{props.label}</span>
          <span className="sr-only">Elegir fecha</span>
        </button>
        {/* Only anchors the native calendar, which the button opens. */}
        <input
          ref={inputRef}
          type="date"
          aria-hidden
          tabIndex={-1}
          min="2000-01-01"
          max="2099-12-31"
          value={props.date}
          onChange={(event) => event.target.value && props.onPickDate(event.target.value)}
          className="pointer-events-none absolute inset-0 -z-10 opacity-0"
        />
      </div>
      <button
        type="button"
        className={arrowClass}
        aria-label={props.nextLabel}
        onClick={props.onNext}
        disabled={props.isNextDisabled}
      >
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </div>
  )
}
