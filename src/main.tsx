import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { FullPageLoader } from '@/components/ui/feedback'
import './index.css'

const isConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID,
)

// Loaded on demand: importing the app initializes Firebase, which throws without keys.
const Root = lazy(() => (isConfigured ? import('@/app/App') : import('@/app/SetupNotice')))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<FullPageLoader />}>
      <Root />
    </Suspense>
  </StrictMode>,
)
