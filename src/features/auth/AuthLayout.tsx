import { Navigate, Outlet, useLocation } from 'react-router'
import { FullPageLoader } from '@/components/ui/feedback'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from './AuthProvider'
import { getPendingInvite } from '@/features/team/pendingInvite'
import { EntriesShowcase } from '@/features/welcome/EntriesShowcase'

export function AuthLayout() {
  const { user, isLoading } = useAuth()
  const { pathname } = useLocation()

  if (isLoading) return <FullPageLoader />
  if (user) {
    const invite = getPendingInvite()
    return <Navigate to={invite ? `/invitacion/${invite.code}` : '/'} replace />
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="hidden flex-col items-center justify-center gap-12 p-12 lg:flex">
        <EntriesShowcase />
        <p className="max-w-md text-center text-4xl leading-[1.1] font-bold tracking-[-0.04em] text-balance">
          La cuenta de tu restaurante, siempre clara
        </p>
      </aside>
      <main className="flex flex-col bg-surface px-5 py-8 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {/* The key restarts the entrance animation between auth screens. */}
          <div key={pathname} className="animate-[toast-in_320ms_var(--ease-out)]">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
