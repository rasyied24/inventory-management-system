import { useEffect, useState } from 'react'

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

  return <h1>API: {status}</h1>
}