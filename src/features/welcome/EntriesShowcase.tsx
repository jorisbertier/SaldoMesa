import {
  CarrotIcon,
  CloudCheckIcon,
  FlameIcon,
  ForkKnifeIcon,
  MopedIcon,
  QrCodeIcon,
  type Icon,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'

interface Entry {
  icon: Icon
  label: string
  detail: string
}

const SAMPLE_ENTRIES: Entry[] = [
  { icon: ForkKnifeIcon, label: 'Almuerzos', detail: 'Bs 480,00' },
  { icon: CarrotIcon, label: 'Verduras', detail: 'Bs 87,50' },
  { icon: FlameIcon, label: 'Gas', detail: 'Bs 45,00' },
]

const SAVED_ENTRIES: Entry[] = [
  { icon: MopedIcon, label: 'Delivery', detail: 'Guardado' },
  { icon: QrCodeIcon, label: 'Pago con QR', detail: 'Guardado' },
]

const SAMPLE_BARS = [45, 62, 38, 74, 56, 92, 80]

// Decorative illustrations: the text next to them carries the message.

export function EntriesShowcase() {
  return (
    <Showcase emblem={<Coin />}>
      <EntryList entries={SAMPLE_ENTRIES} />
    </Showcase>
  )
}

export function OfflineShowcase() {
  return (
    <Showcase emblem={<CloudCheckIcon weight="fill" className="size-14" />}>
      <EntryList entries={SAVED_ENTRIES} />
    </Showcase>
  )
}

export function BalanceShowcase() {
  return (
    <div aria-hidden className="w-full max-w-72 rounded-3xl bg-surface p-6 shadow-card">
      <p className="text-sm text-muted">Saldo del mes</p>
      <p className="mt-1 text-3xl font-bold tracking-[-0.04em]">Bs 12.480,00</p>
      <div className="mt-8 flex h-36 items-end gap-2.5">
        {SAMPLE_BARS.map((height, index) => (
          <span
            key={index}
            className={`flex-1 rounded-lg ${height > 90 ? 'bg-ink' : 'bg-line'}`}
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  )
}

function Showcase({ emblem, children }: { emblem: ReactNode; children: ReactNode }) {
  return (
    <div aria-hidden className="flex w-full max-w-72 flex-col items-center gap-9">
      {children}
      <div className="grid size-30 place-items-center rounded-full bg-surface shadow-card">
        {emblem}
      </div>
    </div>
  )
}

function EntryList({ entries }: { entries: Entry[] }) {
  return (
    <ul className="grid w-full gap-3">
      {entries.map(({ icon: IconComponent, label, detail }) => (
        <li
          key={label}
          className="flex items-center gap-3 rounded-[1.25rem] bg-surface p-3 pr-4 shadow-card"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-sunken">
            <IconComponent weight="fill" className="size-5" />
          </span>
          <span className="flex-1 text-left font-semibold">{label}</span>
          <span className="font-medium text-muted">{detail}</span>
        </li>
      ))}
    </ul>
  )
}

function Coin() {
  return (
    <svg viewBox="0 0 96 96" className="size-24">
      <ellipse cx="54" cy="48" rx="34" ry="40" className="fill-ink" />
      <ellipse cx="42" cy="48" rx="35" ry="41" className="fill-surface" />
      <ellipse cx="41" cy="48" rx="33" ry="39" className="fill-ink" />
      <ellipse
        cx="41"
        cy="48"
        rx="26"
        ry="32"
        fill="none"
        strokeWidth="3"
        className="stroke-surface"
      />
      <text
        x="41"
        y="57"
        textAnchor="middle"
        fontSize="26"
        fontWeight="800"
        letterSpacing="-1"
        className="fill-surface"
      >
        Bs
      </text>
    </svg>
  )
}
