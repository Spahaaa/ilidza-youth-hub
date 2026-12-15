import { useEffect, useState } from 'react'

type Health = 'checking' | 'ok' | 'unreachable'

const healthText: Record<Health, string> = {
  checking: 'Checking the server…',
  ok: 'Server is running: GET /api/health returned ok',
  unreachable: "Can't reach the server",
}

// Temporary page for Phase 0. Phase 3 replaces it with the real layout and routes.
function App() {
  const [health, setHealth] = useState<Health>('checking')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { ok: boolean }) => setHealth(data.ok ? 'ok' : 'unreachable'))
      .catch(() => setHealth('unreachable'))
  }, [])

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Ilidža Youth Hub</h1>
      <p className="text-muted-foreground">{healthText[health]}</p>
    </main>
  )
}

export default App
