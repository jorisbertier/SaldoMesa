import { SegmentedControl } from './SegmentedControl'
import { Stepper } from './Stepper'
import type { Period, PeriodUnit } from '@/lib/period'

interface PeriodPickerProps {
  period: Period
  onChange: (period: Period) => void
  /** Name of the visible period. */
  label: string
  shift: (period: Period, amount: number) => Period
  unitLabels?: Record<PeriodUnit, string>
  isNextDisabled?: boolean
}

const DEFAULT_UNIT_LABELS: Record<PeriodUnit, string> = { day: 'Día', week: 'Semana', month: 'Mes' }

const UNITS: PeriodUnit[] = ['day', 'week', 'month']

/** Chooses day, week or month, and moves between periods by arrows or calendar. */
export function PeriodPicker({
  period,
  onChange,
  label,
  shift,
  unitLabels = DEFAULT_UNIT_LABELS,
  isNextDisabled,
}: PeriodPickerProps) {
  return (
    <>
      <div className="w-full sm:w-auto">
        <SegmentedControl
          label="Periodo"
          options={UNITS.map((unit) => ({ value: unit, label: unitLabels[unit] }))}
          value={period.unit}
          onChange={(unit) => onChange({ ...period, unit })}
        />
      </div>
      <Stepper
        label={label}
        previousLabel="Periodo anterior"
        nextLabel="Periodo siguiente"
        onPrevious={() => onChange(shift(period, -1))}
        onNext={() => onChange(shift(period, 1))}
        isNextDisabled={isNextDisabled}
        date={period.date}
        onPickDate={(date) => onChange({ ...period, date })}
      />
    </>
  )
}
