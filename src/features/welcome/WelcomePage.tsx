import { useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth/AuthProvider'
import { cn } from '@/lib/cn'
import { BalanceShowcase, EntriesShowcase, OfflineShowcase } from './EntriesShowcase'
import { markWelcomeSeen } from './welcomeStorage'

const SLIDES = [
  {
    title: 'Cada movimiento, registrado',
    text: 'Anota tus ventas y gastos en segundos.',
    Showcase: EntriesShowcase,
  },
  {
    title: 'Tu saldo, siempre claro',
    text: 'Mira cuánto entra, cuánto sale y cuánto queda.',
    Showcase: BalanceShowcase,
  },
  {
    title: 'Funciona sin internet',
    text: 'Sigue registrando. Todo se sincroniza al volver la conexión.',
    Showcase: OfflineShowcase,
  },
]

export function WelcomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const isLast = index === SLIDES.length - 1

  if (user) return <Navigate to="/" replace />

  function leaveTo(path: string) {
    markWelcomeSeen()
    void navigate(path)
  }

  function goTo(slide: number) {
    const track = trackRef.current
    // Without an explicit behavior the CSS one applies, reduced motion included.
    track?.scrollTo({ left: slide * track.clientWidth })
  }

  return (
    <main className="mx-auto flex h-dvh min-h-[36rem] max-w-xl flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center px-3 pt-3">
        <div className="col-start-2 flex">
          {SLIDES.map((slide, position) => (
            <button
              key={slide.title}
              type="button"
              onClick={() => goTo(position)}
              aria-label={`Ir a la pantalla ${position + 1}`}
              aria-current={position === index ? 'step' : undefined}
              className="grid min-h-11 place-items-center px-1"
            >
              <span
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  position === index ? 'w-6 bg-ink' : 'w-1.5 bg-muted/40',
                )}
              />
            </button>
          ))}
        </div>
        <Button variant="ghost" className="justify-self-end" onClick={() => leaveTo('/ingresar')}>
          Omitir
        </Button>
      </header>

      <div
        ref={trackRef}
        onScroll={({ currentTarget: track }) =>
          setIndex(Math.round(track.scrollLeft / track.clientWidth))
        }
        className="scrollbar-none flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto motion-safe:scroll-smooth"
      >
        {SLIDES.map(({ title, text, Showcase }) => (
          <section
            key={title}
            className="flex w-full shrink-0 snap-center snap-always flex-col items-center px-6 text-center"
          >
            <div className="flex min-h-0 w-full flex-1 items-center justify-center">
              <Showcase />
            </div>
            <h1 className="max-w-xs text-[2rem] leading-[1.1] font-bold tracking-[-0.04em] text-balance">
              {title}
            </h1>
            <p className="mt-3 min-h-12 max-w-xs text-muted">{text}</p>
          </section>
        ))}
      </div>

      <footer className="mx-auto mt-6 grid w-full max-w-sm gap-1 px-6">
        <Button
          className="min-h-14 text-lg"
          onClick={() => (isLast ? leaveTo('/registro') : goTo(index + 1))}
        >
          {isLast ? 'Crear cuenta' : 'Continuar'}
        </Button>
        <Button variant="ghost" onClick={() => leaveTo('/ingresar')}>
          Ya tengo cuenta
        </Button>
      </footer>
    </main>
  )
}
