import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeftRight, Boxes, House, Package, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import PageHeader from '@/components/shared/PageHeader'
import { useAuth } from '@/features/auth/auth-context'
import { formatQty } from '@/features/items/types'
import { typeInfo, type Transaction } from '@/features/transactions/types'
import { api } from '@/lib/api'

type Stock = { id: number; name: string; unit: string; current_stock: string; minimum_stock: string }
type Data = {
  total_items: number; total_stock: string; low_count: number; today_count: number
  week: { date: string; incoming: number; outgoing: number }[]
  top: Stock[]; alerts: Stock[]; recent: Transaction[]
}

function Panel({ title, to, wide, children }: { title: string; to?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`rounded-2xl border bg-white p-5 shadow-sm ${wide ? 'xl:col-span-2' : ''}`}>
      <div className="mb-4 flex justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {to && <Link to={to} className="text-sm text-primary hover:underline">Lihat semua</Link>}
      </div>
      {children}
    </section>
  )
}

const none = (text: string) => <p className="py-6 text-center text-sm text-muted-foreground">{text}</p>

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<Data>()

  useEffect(() => {
    api<Data>('/api/dashboard').then(setData).catch((e: Error) => toast.error(e.message))
  }, [])

  const stats = [
    { label: 'Barang aktif', value: data?.total_items, icon: Package, color: 'bg-blue-50 text-blue-600' },
    { label: 'Total stok (semua satuan)', value: data && formatQty(data.total_stock), icon: Boxes, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Di bawah minimum', value: data?.low_count, icon: TriangleAlert, color: 'bg-orange-50 text-orange-600' },
    { label: 'Transaksi hari ini', value: data?.today_count, icon: ArrowLeftRight, color: 'bg-violet-50 text-violet-600' },
  ]
  const max = Math.max(1, ...(data?.week.flatMap((d) => [d.incoming, d.outgoing]) ?? []))

  return (
    <div className="space-y-5">
      <PageHeader icon={House} title={`Selamat datang, ${user?.name}`} description="Ringkasan persediaan Toko ATK" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border bg-white p-4 shadow-sm">
            <span className={`rounded-xl p-3 ${color}`}><Icon className="size-5" /></span>
            <div><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-bold">{value ?? '—'}</p></div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Jumlah transaksi 7 hari terakhir" wide>
          <div className="flex h-44 gap-3">
            {data?.week.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end justify-center gap-1">
                  <div className="w-3 rounded-t bg-blue-500" style={{ height: `${(d.incoming / max) * 100}%` }} title={`Masuk: ${d.incoming}`} />
                  <div className="w-3 rounded-t bg-violet-500" style={{ height: `${(d.outgoing / max) * 100}%` }} title={`Keluar: ${d.outgoing}`} />
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(`${d.date}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground"><span className="text-blue-500">●</span> Masuk <span className="ml-3 text-violet-500">●</span> Keluar</p>
        </Panel>

        <Panel title="Stok terbanyak" to="/items">
          {data && !data.top.length && none('Belum ada barang.')}
          <ul className="space-y-3 text-sm">
            {data?.top.map((i) => (
              <li key={i.id} className="flex justify-between gap-3"><span>{i.name}</span><b>{formatQty(i.current_stock)} {i.unit}</b></li>
            ))}
          </ul>
        </Panel>

        <Panel title="Transaksi terbaru" to="/transactions" wide>
          {data && !data.recent.length && none('Belum ada transaksi.')}
          <ul className="divide-y text-sm">
            {data?.recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${typeInfo[t.type].color}`}>{typeInfo[t.type].label}</span>
                <span className="mr-auto">{t.item.name}<span className="block text-xs text-muted-foreground">{t.user.name} · {new Date(t.created_at).toLocaleString('id-ID')}</span></span>
                <b>{typeInfo[t.type].sign}{formatQty(t.quantity)} {t.item.unit}</b>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Peringatan stok" to="/items">
          {data && !data.alerts.length && none('Semua stok aman.')}
          <ul className="space-y-3 text-sm">
            {data?.alerts.map((i) => (
              <li key={i.id}>
                <p className="font-medium">{i.name}</p>
                <p className={Number(i.current_stock) === 0 ? 'text-red-600' : 'text-orange-600'}>
                  Sisa {formatQty(i.current_stock)} {i.unit}, minimum {formatQty(i.minimum_stock)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
