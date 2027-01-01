import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import PageHeader from '@/components/shared/PageHeader'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatQty } from '@/features/items/types'
import { api } from '@/lib/api'

type Row = { id: number; item_code: string; name: string; unit: string; opening: string; incoming: string; outgoing: string; closing: string }

const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i).toLocaleString('id-ID', { month: 'long' }))
const now = new Date()
const years = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2]

export default function ReportsPage() {
  const [month, setMonth] = useState(String(now.getMonth() + 1))
  const [year, setYear] = useState(String(now.getFullYear()))
  const [result, setResult] = useState<{ period: string; rows: Row[]; error?: string }>()
  const period = `${year}-${month.padStart(2, '0')}`

  useEffect(() => {
    let cancelled = false
    api<Row[]>(`/api/reports/monthly?month=${period}`)
      .then((rows) => !cancelled && setResult({ period, rows }))
      .catch((e: Error) => !cancelled && setResult({ period, rows: [], error: e.message }))
    return () => { cancelled = true }
  }, [period])

  return (
    <div className="space-y-5">
      <PageHeader icon={FileText} title="Laporan Bulanan" description="Saldo awal, barang masuk, keluar, dan saldo akhir per barang" />

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex gap-3 border-b p-4">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-40 rounded-xl" aria-label="Bulan"><SelectValue /></SelectTrigger>
            <SelectContent>{months.slice(0, year === String(now.getFullYear()) ? now.getMonth() + 1 : 12).map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={year} onValueChange={(v) => {
            setYear(v)
            if (v === String(now.getFullYear()) && Number(month) > now.getMonth() + 1) setMonth(String(now.getMonth() + 1))
          }}>
            <SelectTrigger className="w-28 rounded-xl" aria-label="Tahun"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        {result?.period !== period ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : !result.rows.length ? (
          <p className="py-14 text-center text-sm text-muted-foreground">{result.error ?? 'Tidak ada data pada periode ini.'}</p>
        ) : (
          <Table className="[&_td]:px-5 [&_th]:px-5">
            <TableHeader>
              <TableRow className="bg-slate-50 text-xs uppercase">
                <TableHead>Barang</TableHead>
                {['Saldo Awal', 'Masuk', 'Keluar', 'Saldo Akhir'].map((h) => <TableHead key={h} className="text-right">{h}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.item_code} · {r.unit}</p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatQty(r.opening)}</TableCell>
                  <TableCell className="text-right tabular-nums text-emerald-600">{formatQty(r.incoming)}</TableCell>
                  <TableCell className="text-right tabular-nums text-red-600">{formatQty(r.outgoing)}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{formatQty(r.closing)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
