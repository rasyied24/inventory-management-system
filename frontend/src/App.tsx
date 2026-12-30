import { useEffect, useState } from 'react'
import { Package } from 'lucide-react'
import { Button } from '@/components/ui/button'

type PingResponse = { message: string }

export default function App() {
  const [status, setStatus] = useState('Menghubungi API...')

  useEffect(() => {
    fetch('/api/ping', { headers: { Accept: 'application/json' } })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<PingResponse>
      })
      .then((data) => setStatus(data.message))
      .catch((err: Error) => setStatus(`Gagal: ${err.message}`))
  }, [])

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">API: {status}</h1>
      <Button>
        <Package /> Toko ATK
      </Button>
    </main>
  )
}