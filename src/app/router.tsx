import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { FullPageLoader, LoadError } from '@/components/ui/feedback'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'

const WelcomePage = lazy(() =>
  import('@/features/welcome/WelcomePage').then((m) => ({ default: m.WelcomePage })),
)
const JoinPage = lazy(() =>
  import('@/features/team/JoinPage').then((m) => ({ default: m.JoinPage })),
)
const TransactionsPage = lazy(() =>
  import('@/features/transactions/TransactionsPage').then((m) => ({ default: m.TransactionsPage })),
)
const ReportsPage = lazy(() =>
  import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)
const AnalysisPage = lazy(() =>
  import('@/features/analysis/AnalysisPage').then((m) => ({ default: m.AnalysisPage })),
)
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

export const router = createBrowserRouter([
  {
    errorElement: <LoadError />,
    children: [
      {
        path: '/bienvenida',
        element: (
          <Suspense fallback={<FullPageLoader />}>
            <WelcomePage />
          </Suspense>
        ),
      },
      {
        path: '/invitacion/:code',
        element: (
          <Suspense fallback={<FullPageLoader />}>
            <JoinPage />
          </Suspense>
        ),
      },
      {
        element: <AuthLayout />,
        children: [
          { path: '/ingresar', element: <LoginPage /> },
          { path: '/registro', element: <RegisterPage /> },
          { path: '/recuperar', element: <ResetPasswordPage /> },
        ],
      },
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/movimientos', element: <TransactionsPage /> },
          { path: '/reportes', element: <ReportsPage /> },
          { path: '/analizar', element: <AnalysisPage /> },
          { path: '/ajustes', element: <SettingsPage /> },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
