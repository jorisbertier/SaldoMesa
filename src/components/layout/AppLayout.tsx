import {
  ChartBarIcon,
  FileMagnifyingGlassIcon,
  GearSixIcon,
  HouseIcon,
  ReceiptIcon,
  type Icon,
} from '@phosphor-icons/react'
import { Plus, WifiOff } from 'lucide-react'
import { Suspense } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { FullPageLoader } from '@/components/ui/feedback'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/features/auth/AuthProvider'
import { hasSeenWelcome } from '@/features/welcome/welcomeStorage'
import { useRestaurantName } from '@/features/restaurant/useRestaurantName'
import {
  TransactionEditorProvider,
  useTransactionEditor,
} from '@/features/transactions/TransactionEditorProvider'
import { TeamProvider, useTeam } from '@/features/team/TeamProvider'
import { fullName } from '@/features/team/types'
import { cn } from '@/lib/cn'
import { useIsOnline } from './useIsOnline'

interface NavItem {
  to: string
  label: string
  icon: Icon
}

const NAV_ITEMS: [NavItem, NavItem, NavItem, NavItem] = [
  { to: '/', label: 'Resumen', icon: HouseIcon },
  { to: '/movimientos', label: 'Movimientos', icon: ReceiptIcon },
  { to: '/reportes', label: 'Reportes', icon: ChartBarIcon },
  { to: '/ajustes', label: 'Ajustes', icon: GearSixIcon },
]

// The phone bar has room for four links, so there this one is opened from Ajustes.
const SIDEBAR_ITEMS: NavItem[] = [
  ...NAV_ITEMS.slice(0, 3),
  { to: '/analizar', label: 'Analizar', icon: FileMagnifyingGlassIcon },
  ...NAV_ITEMS.slice(3),
]

export function AppLayout() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <FullPageLoader />
  if (!user) return <Navigate to={hasSeenWelcome() ? '/ingresar' : '/bienvenida'} replace />
  return (
    <TeamProvider>
      <TransactionEditorProvider>
        <Shell />
      </TransactionEditorProvider>
    </TeamProvider>
  )
}

function Shell() {
  const isOnline = useIsOnline()
  return (
    <div className="lg:grid lg:grid-cols-[17rem_1fr]">
      <Sidebar />
      <main className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-6 pb-32 sm:px-6 lg:px-10 lg:py-10">
        {!isOnline && (
          <p
            role="status"
            className="mb-4 flex items-center gap-3 rounded-2xl bg-surface shadow-card px-4 py-3 text-sm font-medium"
          >
            <WifiOff aria-hidden className="size-4 shrink-0" />
            Sin conexión. Puedes seguir registrando: se sincronizará al volver el internet.
          </p>
        )}
        <Suspense fallback={<FullPageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  )
}

/** Keeps the selected month when moving between sections. */
function useNavTarget() {
  const { search } = useLocation()
  return (pathname: string) => ({ pathname, search })
}

function Sidebar() {
  const restaurantName = useRestaurantName()
  const { me } = useTeam()
  const getTarget = useNavTarget()
  const { pathname } = useLocation()
  const activeIndex = SIDEBAR_ITEMS.findIndex(({ to }) => to === pathname)
  return (
    <aside className="sticky top-4 m-4 mr-0 hidden h-[calc(100dvh-2rem)] flex-col rounded-[2rem] bg-surface p-4 shadow-card lg:flex">
      <Logo className="px-2 py-2" />
      <nav aria-label="Principal" className="relative mt-8 grid gap-1">
        {/* Slides to the active link: each step is one link (3rem) plus the gap (0.25rem). */}
        {activeIndex >= 0 && (
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-12 rounded-full bg-brand transition-transform duration-400 ease-out"
            style={{ transform: `translateY(${activeIndex * 3.25}rem)` }}
          />
        )}
        {SIDEBAR_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={getTarget(to)}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'group relative flex h-12 items-center gap-3 rounded-full px-4 font-semibold transition-colors duration-300',
                isActive ? 'text-on-brand' : 'text-muted hover:bg-sunken hover:text-ink',
              )
            }
          >
            <Icon
              aria-hidden
              weight="fill"
              className="size-5 transition-transform duration-300 ease-out group-hover:scale-115 group-hover:-rotate-6 group-active:scale-95"
            />
            <span className="transition-transform duration-300 ease-out group-hover:translate-x-0.5">
              {label}
            </span>
          </NavLink>
        ))}
      </nav>
      {restaurantName && (
        <div className="mt-auto flex items-center gap-3 rounded-3xl bg-sunken p-3">
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-2xl bg-surface font-bold shadow-card"
          >
            {restaurantName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 text-sm">
            <p className="truncate font-semibold">{restaurantName}</p>
            {me && <p className="truncate text-muted">{fullName(me)}</p>}
          </div>
        </div>
      )}
    </aside>
  )
}

function BottomNav() {
  const { openNew } = useTransactionEditor()
  const [first, second, third, fourth] = NAV_ITEMS
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg rounded-full bg-surface px-2 shadow-[0_8px_32px_rgb(0_0_0/0.16)] ring-1 ring-line/60 lg:hidden"
    >
      <div className="grid grid-cols-5 items-center">
        <BottomNavLink item={first} />
        <BottomNavLink item={second} />
        <button
          type="button"
          onClick={() => openNew()}
          aria-label="Nuevo movimiento"
          className="grid size-12 place-items-center justify-self-center rounded-full bg-brand text-on-brand transition active:scale-95"
        >
          <Plus aria-hidden className="size-6" />
        </button>
        <BottomNavLink item={third} />
        <BottomNavLink item={fourth} />
      </div>
    </nav>
  )
}

function BottomNavLink({ item: { to, label, icon: Icon } }: { item: NavItem }) {
  const getTarget = useNavTarget()
  return (
    <NavLink
      to={getTarget(to)}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'flex min-h-16 flex-col items-center justify-center gap-1 text-[0.625rem] font-semibold transition',
          isActive ? 'text-ink' : 'text-muted/80',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            aria-hidden
            weight="fill"
            className={cn(
              'size-5 transition-transform duration-300 ease-out',
              isActive && '-translate-y-0.5 scale-115',
            )}
          />
          {label}
        </>
      )}
    </NavLink>
  )
}
