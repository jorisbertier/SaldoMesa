import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'

interface Toast {
  id: number
  message: string
  action?: { label: string; onClick: () => void }
}

const ToastContext = createContext<((toast: Omit<Toast, 'id'>) => void) | null>(null)

const DURATION_MS = 6000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)

  const showToast = useCallback((next: Omit<Toast, 'id'>) => {
    setToast((previous) => ({ ...next, id: (previous?.id ?? 0) + 1 }))
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), DURATION_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={showToast}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-40 flex justify-center lg:bottom-6"
      >
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex min-h-12 animate-[toast-in_280ms_var(--ease-out)] items-center gap-3 rounded-full bg-ink px-5 text-canvas shadow-lg"
          >
            <span className="py-3 text-sm font-medium">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="min-h-11 px-1 text-sm font-bold underline underline-offset-4"
                onClick={() => {
                  toast.action?.onClick()
                  setToast(null)
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  )
}

export function useToast() {
  const showToast = use(ToastContext)
  if (!showToast) throw new Error('useToast must be used inside ToastProvider')
  return showToast
}
