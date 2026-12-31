import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

export default function DashboardPage() {
  const { user, logout } = useAuth()

  return (
    <main className="space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Halo, {user?.name}</h1>
      <p className="text-muted-foreground">Role: {user?.role}</p>
      <Button variant="outline" onClick={() => void logout()}>
        <LogOut /> Keluar
      </Button>
    </main>
  )
}
