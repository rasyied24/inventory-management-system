import { useState } from 'react'
import { ArrowLeftRight, Box, FileText, House, LogOut, Menu, Package, Users } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useAuth } from '@/features/auth/auth-context'

const menu = [
  { to: '/', label: 'Dashboard', icon: House },
  { to: '/items', label: 'Master Barang', icon: Package },
  { to: '/transactions', label: 'Transaksi Stok', icon: ArrowLeftRight },
  { to: '/reports', label: 'Laporan', icon: FileText },
  { to: '/users', label: 'Pengguna', icon: Users, ownerOnly: true },
]

const itemClass = 'flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium'

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth()

  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto bg-[#161d36] p-4 text-white">
      <div className="flex items-center gap-3 px-2">
        <Box className="size-10 text-blue-500" />
        <p className="font-semibold leading-tight">Inventory Management<br />
          <span className="text-sm font-normal text-slate-300">Toko ATK</span></p>
      </div>
      <nav className="space-y-1">
        {menu.filter((m) => !m.ownerOnly || user?.role === 'owner').map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}
            className={({ isActive }) =>
              `${itemClass} ${isActive ? 'bg-primary' : 'text-slate-300 hover:bg-white/10'}`}>
            <Icon className="size-5" /> {label}
          </NavLink>
        ))}
      </nav>
      <button type="button" onClick={() => void logout()}
        className={`${itemClass} mt-auto text-slate-300 hover:bg-white/10`}>
        <LogOut className="size-5" /> Keluar
      </button>
    </div>
  )
}

export default function AppLayout() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const initials = user?.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="flex h-dvh bg-[#e9eefa]">
      <aside className="hidden w-60 shrink-0 lg:block"><Sidebar /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 gap-0 border-0 bg-[#161d36] p-0 text-white" aria-describedby={undefined}>
          <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
          <Sidebar onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-[#f1f4fc] px-4">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu" onClick={() => setOpen(true)}>
            <Menu />
          </Button>
          <div className="ml-auto flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{initials}</span>
            <p className="text-sm font-medium leading-tight">{user?.name}<br />
              <span className="font-normal text-muted-foreground">{user?.role === 'owner' ? 'Owner' : 'Staff'}</span></p>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  )
}
