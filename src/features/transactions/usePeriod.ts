import { useSearchParams } from 'react-router'
import { isDateKey, today } from '@/lib/dates'
import { isInRange, periodRange, type Period, type PeriodUnit } from '@/lib/period'

const UNIT_PARAMS: Record<PeriodUnit, string> = { day: 'dia', week: 'semana', month: 'mes' }

/** Period kept in the URL (?vista=semana&fecha=YYYY-MM-DD) so it survives reloads and navigation. */
export function usePeriod() {
  const [params, setParams] = useSearchParams()
  const unit =
    (Object.keys(UNIT_PARAMS) as PeriodUnit[]).find(
      (key) => UNIT_PARAMS[key] === params.get('vista'),
    ) ?? 'month'
  const dateParam = params.get('fecha')
  const period: Period = { unit, date: isDateKey(dateParam) ? dateParam : today() }

  function setPeriod(next: Period) {
    const nextParams: Record<string, string> = {}
    if (next.unit !== 'month') nextParams.vista = UNIT_PARAMS[next.unit]
    // The current period follows the calendar instead of staying on a fixed date.
    if (!isInRange(today(), periodRange(next))) nextParams.fecha = next.date
    setParams(nextParams, { replace: true })
  }

  return [period, setPeriod] as const
}
