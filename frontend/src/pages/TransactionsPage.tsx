import { useEffect, useState } from 'react'
import { ArrowLeftRight, Eye, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useSearchParams } from 'react-router'
import PageHeader from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatQty, type Paginated } from '@/features/items/types'
import TransactionFormDialog from '@/features/transactions/TransactionFormDialog'
import { typeInfo, type Transaction } from '@/features/transactions/types'
import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/auth-context'
import { getPending, sendTransaction } from '@/features/transactions/pending'

export default function TransactionsPage() {
  const [filters, setFilters] = useState({ search: '', type: '', page: 1 })
  const [version, setVersion] = useState(0)
  const [list, setList] = useState<Paginated<Transaction>>()
  const [form, setForm] = useState<{ original: Transaction | null }>()
  const [detail, setDetail] = useState<Transaction>()
  const userId = useAuth().user!.id
  const pending = getPending(userId)

  async function resend() {
    if (!pending) return
    try {
      await sendTransaction(userId, pending)
      toast.success('Transaksi tersimpan satu kali.')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal mengirim.')
    }
    setVersion((v) => v + 1)
  }
  const [params, setParams] = useSearchParams()
  const itemId = params.get('item') ?? ''
  const query = new URLSearchParams({ ...filters, item_id: itemId, page: String(filters.page) }).toString()

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      api<Paginated<Transaction>>(`/api/transactions?${query}`)
        .then((data) => !cancelled && setList(data))
        .catch((e: Error) => toast.error(e.message))
    }, 300)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [query, version])

  const open = (id: number) => api<Transaction>(`/api/transactions/${id}`).then(setDetail).catch((e: Error) => toast.error(e.message))
  const qty = (t: Transaction) => `${typeInfo[t.type].sign}${formatQty(t.quantity)}`

  const rows: [string, string | null | undefined][] = detail ? [
    ['Barang', `${detail.item.item_code} · ${detail.item.name}`],
    ['Jenis', typeInfo[detail.type].label],
    ['Jumlah', `${qty(detail)} ${detail.item.unit}`],
    ['Tanggal transaksi', new Date(`${detail.transaction_date}T00:00:00`).toLocaleDateString('id-ID')],
    ['Dicatat pada', new Date(detail.created_at).toLocaleString('id-ID')],
    ['Dicatat oleh', detail.user.name],
    ['Supplier', detail.supplier_name],
    ['Tujuan', detail.destination],
    ['Mengoreksi', detail.corrects?.transaction_number],
    ['Alasan koreksi', detail.correction_reason],
    ['Catatan', detail.notes],
    ['Dikoreksi oleh', detail.corrections?.map((c) => `${c.transaction_number} (${qty(c)})`).join(', ')],
  ] : []

  return (
    <div className="space-y-5">
      <PageHeader icon={ArrowLeftRight} title="Transaksi Stok" description="Catat dan telusuri pergerakan stok"
        action={<Button disabled={!!pending} className="h-11 px-5" onClick={() => setForm({ original: null })}><Plus /> Catat Transaksi</Button>} />

      {pending && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm">
          <span>Belum terkonfirmasi: <b>{pending.summary}</b>. Aman dikirim ulang, tidak akan dobel.</span>
          <Button size="sm" onClick={() => void resend()}>Kirim ulang</Button>
        </div>
      )}

      {itemId && (
        <div className="flex items-center justify-between rounded-xl border bg-white px-4 py-2 text-sm">
          <span>Riwayat barang: <b>{list?.data[0]?.item.name ?? '—'}</b></span>
          <Button variant="outline" size="sm" onClick={() => { setParams({}); setFilters({ ...filters, page: 1 }) }}>Tampilkan semua</Button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap gap-3 border-b p-4">
          <Input className="h-10 max-w-sm rounded-xl" placeholder="Cari nomor transaksi atau barang..." aria-label="Cari transaksi"
            value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <Select value={filters.type || 'all'} onValueChange={(v) => setFilters({ ...filters, type: v === 'all' ? '' : v, page: 1 })}>
            <SelectTrigger className="w-48 rounded-xl data-[size=default]:h-10" aria-label="Jenis"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Jenis</SelectItem>
              {Object.entries(typeInfo).map(([v, t]) => <SelectItem key={v} value={v}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {!list?.data.length ? (
          <p className="py-14 text-center text-sm text-muted-foreground">{list ? 'Belum ada transaksi.' : 'Memuat...'}</p>
        ) : (
          <Table className="[&_td]:px-5 [&_th]:px-5">
            <TableHeader>
              <TableRow className="bg-slate-50 text-xs uppercase">
                <TableHead>Transaksi</TableHead><TableHead>Barang</TableHead><TableHead>Jenis</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>{itemId && <TableHead className="text-right">Saldo</TableHead>}<TableHead>Oleh</TableHead><TableHead className="w-px">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.map((t) => (
                <TableRow key={t.id} className="hover:bg-blue-50/50">
                  <TableCell>
                    <p className="font-medium">{t.transaction_number}</p>
                    <p className="text-xs text-muted-foreground">{new Date(`${t.transaction_date}T00:00:00`).toLocaleDateString('id-ID')}</p>
                  </TableCell>
                  <TableCell>{t.item.name}</TableCell>
                  <TableCell><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${typeInfo[t.type].color}`}>{typeInfo[t.type].label}</span></TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{qty(t)}</TableCell>
                  {itemId && <TableCell className="text-right tabular-nums">{t.balance && formatQty(t.balance)}</TableCell>}
                  <TableCell>{t.user.name}</TableCell>
                  <TableCell><Button variant="ghost" size="icon" aria-label="Detail" onClick={() => void open(t.id)}><Eye /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {list && (
          <div className="flex items-center justify-between border-t p-4 text-sm text-muted-foreground">
            <span>{list.total} transaksi · halaman {list.current_page} dari {list.last_page}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={filters.page >= list.last_page} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(undefined)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{detail?.transaction_number}</DialogTitle></DialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {rows.filter(([, v]) => v).map(([label, value]) => (
              <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <Button variant="outline" disabled={!!pending} onClick={() => { setForm({ original: detail ?? null }); setDetail(undefined) }}>Koreksi transaksi</Button>
        </DialogContent>
      </Dialog>

      {form && <TransactionFormDialog original={form.original} onClose={() => setForm(undefined)}
        onSaved={() => { setForm(undefined); setVersion((v) => v + 1) }} />}
    </div>
  )
}
