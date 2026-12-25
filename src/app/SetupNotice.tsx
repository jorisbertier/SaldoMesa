/** Shown instead of a blank page while the Firebase keys are missing. */
export default function SetupNotice() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-4 p-6">
      <h1 className="text-3xl font-bold tracking-tight">Falta conectar Firebase</h1>
      <p className="text-muted">
        Copia <code className="font-semibold text-ink">.env.example</code> como{' '}
        <code className="font-semibold text-ink">.env.local</code>, completa las claves de tu
        proyecto y reinicia el servidor.
      </p>
      <p className="text-muted">
        Para probar sin proyecto, ejecuta{' '}
        <code className="font-semibold text-ink">npm run dev:local</code>.
      </p>
    </main>
  )
}
