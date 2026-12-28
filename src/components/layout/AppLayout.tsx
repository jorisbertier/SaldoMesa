import {
  ChartBarIcon,
  FileMagnifyingGlassIcon,
  GearSixIcon,
  HouseIcon,
  ReceiptIcon,
  type Icon,
} from '@phosphor-icons/react'
import { ChevronLeft, Plus, WifiOff } from 'lucide-react'
import { Suspense, useState } from 'react'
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
import { saveSidebarCollapsed, wasSidebarCollapsed } from './sidebarStorage'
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
  const [isCollapsed, setIsCollapsed] = useState(wasSidebarCollapsed)

  function toggleSidebar() {
    setIsCollapsed(!isCollapsed)
    saveSidebarCollapsed(!isCollapsed)
  }

  return (
    <div
      className={cn(
        'transition-[grid-template-columns] duration-300 ease-out lg:grid',
        isCollapsed ? 'lg:grid-cols-[6rem_minmax(0,1fr)]' : 'lg:grid-cols-[17rem_minmax(0,1fr)]',
      )}
    >
      <Sidebar isCollapsed={isCollapsed} onToggle={toggleSidebar} />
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

interface SidebarProps {
  isCollapsed: boolean
  onToggle: () => void
}

/** Collapsed, only the icons stay visible; the names remain for screen readers. */
function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const restaurantName = useRestaurantName()
  const { me } = useTeam()
  const getTarget = useNavTarget()
  const { pathname } = useLocation()
  const activeIndex = SIDEBAR_ITEMS.findIndex(({ to }) => to === pathname)
  const fading = cn('transition-opacity duration-200', isCollapsed && 'opacity-0')
  return (
    <aside className="sticky top-4 z-20 m-4 mr-0 hidden h-[calc(100dvh-2rem)] flex-col rounded-[2rem] bg-surface p-4 shadow-card lg:flex">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!isCollapsed}
        aria-label="Menú lateral"
        title={isCollapsed ? 'Expandir menú' : 'Contraer menú'}
        className="absolute top-6.5 -right-4 grid size-8 place-items-center rounded-full bg-surface text-muted shadow-card transition hover:bg-brand hover:text-on-brand active:scale-95"
      >
        <ChevronLeft
          aria-hidden
          className={cn(
            'size-4 transition-transform duration-300 ease-out',
            isCollapsed && 'rotate-180',
          )}
        />
      </button>
      <div className="overflow-hidden whitespace-nowrap">
        <Logo className="block w-max px-1.5 py-2" />
      </div>
      <nav aria-label="Principal" className="relative mt-8 grid grid-cols-1 gap-1">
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
                'group relative flex h-12 items-center gap-3 rounded-full px-3.5 font-semibold transition-colors duration-300',
                isActive ? 'text-on-brand' : 'text-muted hover:bg-sunken hover:text-ink',
              )
            }
          >
            <Icon
              aria-hidden
              weight="fill"
              className="size-5 shrink-0 transition-transform duration-300 ease-out group-hover:scale-115 group-hover:-rotate-6 group-active:scale-95"
            />
            <span className={cn('min-w-0 overflow-hidden whitespace-nowrap', fading)}>{label}</span>
            {isCollapsed && <Tooltip>{label}</Tooltip>}
          </NavLink>
        ))}
      </nav>
      {restaurantName && (
        <div
          className={cn(
            'group relative mt-auto flex items-center gap-3 bg-sunken transition-all duration-300 ease-out',
            isCollapsed ? 'rounded-[1.25rem] p-1' : 'rounded-3xl p-3',
          )}
        >
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-2xl bg-surface font-bold shadow-card"
          >
            {restaurantName.charAt(0).toUpperCase()}
          </span>
          <div className={cn('min-w-0 text-sm', fading)}>
            <p className="truncate font-semibold">{restaurantName}</p>
            {me && <p className="truncate text-muted">{fullName(me)}</p>}
          </div>
          {isCollapsed && <Tooltip>{restaurantName}</Tooltip>}
        </div>
      )}
    </aside>
  )
}

/** Names an icon of the collapsed sidebar on hover or keyboard focus. */
function Tooltip({ children }: { children: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-full ml-6 -translate-x-1 -translate-y-1/2 rounded-full bg-ink px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-surface opacity-0 transition duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
    >
      {children}
    </span>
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
