import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { formatCompact, formatMoney } from '@/lib/money'
import { niceStep } from './scale'

export interface AxisLabel {
  key: string
  /** Leave empty to skip it. */
  text: string
  /** Replaces the text on phones, where long labels would collide. */
  compactText?: string
}

/** Maps values to percentages of the plot height, measured from its top. */
export interface Scale {
  toTop: (value: number) => number
  toSize: (value: number) => number
}

interface ChartFrameProps {
  label: string
  legend: ReactNode
  axisLabels: AxisLabel[]
  /** Largest value above and below zero, both positive. */
  above: number
  below: number
  formatTick?: (value: number) => string
  renderTooltip: (index: number) => ReactNode
  children: (scale: Scale, activeIndex: number | null) => ReactNode
}

const TARGET_TICKS = 5

/** Grid, axes, legend and the pointer, touch and keyboard tooltip shared by time charts. */
export function ChartFrame({
  label,
  legend,
  axisLabels,
  above,
  below,
  formatTick = formatCompact,
  renderTooltip,
  children,
}: ChartFrameProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const count = axisLabels.length

  const step = niceStep(above + below, TARGET_TICKS)
  const top = Math.ceil(above / step) * step
  const bottom = Math.ceil(below / step) * step
  const range = top + bottom || step
  const toSize = (value: number) => (value / range) * 100
  const scale: Scale = { toSize, toTop: (value) => toSize(top - value) }
  const ticks = Array.from({ length: Math.round(range / step) + 1 }, (_, i) => top - i * step)

  // Data may shrink while a column is active.
  const active = activeIndex !== null && activeIndex < count ? activeIndex : null
  const activeCenter = active === null ? 0 : columnCenter(active, count)

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - box.left) / box.width) * count)
    setActiveIndex(Math.min(count - 1, Math.max(0, index)))
  }

  function handleKey(event: KeyboardEvent) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!move) return
    event.preventDefault()
    setActiveIndex((index) =>
      Math.min(count - 1, Math.max(0, (index ?? (move > 0 ? -1 : 1)) + move)),
    )
  }

  return (
    <figure>
      <figcaption className="mb-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {legend}
      </figcaption>

      <div className="flex gap-3">
        <div
          aria-hidden
          className="relative w-12 shrink-0 text-right text-xs text-muted tabular-nums"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
              style={{ top: `${scale.toTop(tick)}%` }}
            >
              {formatTick(tick)}
            </span>
          ))}
        </div>

        <div
          className="relative h-56 flex-1 touch-pan-y rounded sm:h-64"
          role="group"
          tabIndex={0}
          aria-label={`${label}. Usa las flechas para recorrer los valores.`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActiveIndex(null)}
          onKeyDown={handleKey}
          onBlur={() => setActiveIndex(null)}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className={cn('absolute inset-x-0 h-px', tick === 0 ? 'bg-muted' : 'bg-line')}
              style={{ top: `${scale.toTop(tick)}%` }}
            />
          ))}

          {children(scale, active)}

          {active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute -top-3 z-10 w-max rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-sm shadow-lg"
              style={{ left: `${activeCenter}%`, transform: `translateX(-${activeCenter}%)` }}
            >
              {renderTooltip(active)}
            </div>
          )}
        </div>
      </div>

      <div aria-hidden className="mt-2 ml-15 flex text-xs text-muted tabular-nums">
        {axisLabels.map(({ key, text, compactText }) => (
          <span key={key} className="flex flex-1 justify-center overflow-visible">
            <span className="w-0">
              <span className="block w-max -translate-x-1/2">
                <span className="sm:hidden">{compactText ?? text}</span>
                <span className="max-sm:hidden">{text}</span>
              </span>
            </span>
          </span>
        ))}
      </div>
    </figure>
  )
}

/** Horizontal center of a column, as a percentage of the plot width. */
export const columnCenter = (index: number, count: number) => ((index + 0.5) / count) * 100

export function LegendItem({ marker, children }: { marker: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span className={marker} />
      {children}
    </span>
  )
}

interface TooltipRowProps {
  /** Background class of the marker. */
  color: string
  label: string
  value: number
}

export function TooltipRow({ color, label, value }: TooltipRowProps) {
  return (
    <p className="flex items-center gap-2">
      <span className={cn('h-0.5 w-3 rounded-full', color)} />
      <strong className="font-semibold tabular-nums">{formatMoney(value)}</strong>
      <span className="text-muted">{label}</span>
    </p>
  )
}
