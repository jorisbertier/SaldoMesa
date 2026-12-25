import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { dayLabel, today, toWeeks, weekdayIndex, weekdayName } from '@/lib/dates'
import type { Transaction } from './types'

interface DayStripProps {
  dates: string[]
  transactions: Transaction[]
  selected: string | null
  /** Receives null when the selected day is pressed again. */
  onSelect: (date: string | null) => void
}

/**
 * Days to pick from: one swipeable week at a time, or the whole month in a row on wide screens.
 * Dots tell which days have income (green) or expenses (red).
 */
export function DayStrip({ dates, transactions, selected, onSelect }: DayStripProps) {
  const weeks = toWeeks(dates)
  const pressed = usePressedDay(selected)
  const stripRef = useWeekScroll(dates[0], selected)

  const withIncome = new Set<string>()
  const withExpense = new Set<string>()
  for (const { type, date } of transactions)
    (type === 'income' ? withIncome : withExpense).add(date)

  function handlePress(date: string) {
    const next = date === pressed.day ? null : date
    pressed.press(next)
    onSelect(next)
  }

  return (
    <div
      ref={stripRef}
      role="group"
      aria-label="Filtrar por día"
      className="scrollbar-none relative mb-4 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl bg-surface shadow-card motion-safe:scroll-smooth xl:p-2"
    >
      {weeks.map((week, weekIndex) => (
        <div
          key={weekIndex}
          data-week={week.find((date) => date !== null)}
          className="grid w-full shrink-0 snap-center snap-always grid-cols-7 gap-1 p-2 xl:contents"
        >
          {week.map((date, dayIndex) => {
            if (!date) return <span key={dayIndex} className="xl:hidden" />
            const isSelected = date === pressed.day
            const isToday = date === today()
            const activity = [
              withIncome.has(date) && 'con ingresos',
              withExpense.has(date) && 'con egresos',
            ].filter(Boolean)
            return (
              <button
                key={dayIndex}
                type="button"
                aria-pressed={isSelected}
                aria-label={[dayLabel(date), ...activity].join(', ')}
                onClick={() => handlePress(date)}
                className={cn(
                  'flex min-h-16 flex-1 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-2xl transition duration-100 select-none active:scale-95',
                  isSelected ? 'bg-brand text-on-brand' : 'hover:bg-sunken',
                  isToday && !isSelected && 'bg-sunken',
                )}
              >
                <span className={cn('text-xs', isSelected ? 'opacity-70' : 'text-muted')}>
                  {weekdayName(weekdayIndex(date)).charAt(0)}
                </span>
                <span className="font-semibold tabular-nums">{Number(date.slice(8))}</span>
                <span className="flex h-1.5 gap-0.5">
                  {withIncome.has(date) && <Dot className="bg-income" isOnDark={isSelected} />}
                  {withExpense.has(date) && <Dot className="bg-expense" isOnDark={isSelected} />}
                </span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** Shows a press at once, before the page has finished updating for it. */
function usePressedDay(selected: string | null) {
  const [state, setState] = useState({ selected, day: selected })
  // The page caught up, or the day changed elsewhere.
  if (state.selected !== selected) setState({ selected, day: selected })
  return { day: state.day, press: (day: string | null) => setState({ selected, day }) }
}

/** Brings the week of the selected day into view, and leaves the strip alone when it already is. */
function useWeekScroll(firstDate: string | undefined, selected: string | null) {
  const stripRef = useRef<HTMLDivElement>(null)
  const shownFirstDate = useRef<string>(undefined)

  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    const hasNewDates = shownFirstDate.current !== firstDate
    shownFirstDate.current = firstDate
    if (!selected && !hasNewDates) return

    const focusDate = selected ?? today()
    const weeks = [...strip.querySelectorAll<HTMLElement>('[data-week]')]
    const target = weeks.findLast((week) => week.dataset.week! <= focusDate) ?? weeks[0]
    // Without a selection, only the current month opens on today.
    const isCurrentMonth = firstDate?.slice(0, 7) === focusDate.slice(0, 7)
    const left = selected || isCurrentMonth ? (target?.offsetLeft ?? 0) : 0
    if (Math.abs(strip.scrollLeft - left) < 2) return
    strip.scrollTo({ left, behavior: hasNewDates ? 'instant' : 'auto' })
  }, [selected, firstDate])

  return stripRef
}

function Dot({ className, isOnDark }: { className: string; isOnDark: boolean }) {
  return (
    <span className={cn('size-1.5 rounded-full', className, isOnDark && 'ring-1 ring-white')} />
  )
}
