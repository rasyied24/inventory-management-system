import { ArrowLeftRight, Boxes, Package, TriangleAlert } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/features/auth/auth-context'

const stats = [
  { label: 'Total barang', icon: Package, color: 'bg-blue-100 text-blue-600' },
  { label: 'Total stok', icon: Boxes, color: 'bg-emerald-100 text-emerald-600' },
  { label: 'Stok menipis', icon: TriangleAlert, color: 'bg-orange-100 text-orange-600' },
  { label: 'Transaksi hari ini', icon: ArrowLeftRight, color: 'bg-violet-100 text-violet-600' },
]

const panels = [
  { title: 'Ringkasan stok masuk dan keluar', empty: 'Belum ada transaksi.', span: 'xl:col-span-2' },
  { title: 'Stok terbanyak', empty: 'Belum ada barang.', span: '' },
  { title: 'Transaksi terbaru', empty: 'Belum ada transaksi.', span: 'xl:col-span-2' },
  { title: 'Peringatan stok', empty: 'Belum ada peringatan.', span: '' },
]

export default function DashboardPage() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Selamat datang, {user?.name}</h1>
        <p className="text-muted-foreground">Ringkasan persediaan Toko ATK.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-4">
              <span className={`rounded-full p-4 ${color}`}><Icon className="size-6" /></span>
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-2xl font-bold">—</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        {panels.map(({ title, empty, span }) => (
          <Card key={title} className={span}>
            <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
            <CardContent className="flex min-h-48 items-center justify-center text-sm text-muted-foreground">
              {empty}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
