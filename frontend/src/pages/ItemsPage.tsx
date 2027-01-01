import { useEffect, useState } from 'react'
import { Ban, History, CircleCheck, Ellipsis, Eye, Package, PackageX, Pencil, Plus, Search, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router'
import PageHeader from '@/components/shared/PageHeader'
import StatCard from '@/components/shared/StatCard'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import ItemFormDialog from '@/features/items/ItemFormDialog'
import { formatQty, type Item, type Paginated } from '@/features/items/types'
import { api } from '@/lib/api'
import { askReason, confirmAction } from '@/lib/confirm'

type Summary = { total: number; low_stock: number; empty_stock: number; inactive: number; units: string[] }

function statusOf(item: Item) {
  const stock = Number(item.current_stock)
  if (!item.is_active) return { label: 'Nonaktif', badge: 'bg-slate-100 text-slate-600', text: 'text-slate-500' }
  if (stock === 0) return { label: 'Stok Habis', badge: 'bg-red-50 text-red-700', text: 'text-red-600' }
  if (stock < Number(item.minimum_stock)) return { label: 'Stok Minimum', badge: 'bg-orange-50 text-orange-700', text: 'text-orange-600' }
  return { label: 'Aktif', badge: 'bg-emerald-50 text-emerald-700', text: 'text-emerald-600' }
}

const empty = { search: '', status: '', unit: '', page: 1 }

export default function ItemsPage() {
  const isOwner = useAuth().user?.role === 'owner'
  const navigate = useNavigate()
  const [filters, setFilters] = useState(empty)
  const [version, setVersion] = useState(0)
  const [summary, setSummary] = useState<Summary>()
  const [result, setResult] = useState<{ key: string; list?: Paginated<Item>; error?: string }>()
  const [editing, setEditing] = useState<Item | 'new' | null>(null)
  const [detail, setDetail] = useState<Item | null>(null)

  const query = new URLSearchParams({ ...filters, page: String(filters.page) }).toString()
  const key = `${query}#${version}`
  const list = result?.list
  const filtered = Boolean(filters.search || filters.status || filters.unit)
  const filter = (patch: Partial<typeof empty>) => setFilters((f) => ({ ...f, page: 1, ...patch }))
  const refresh = () => setVersion((v) => v + 1)

  useEffect(() => {
    api<Summary>('/api/items/summary').then(setSummary).catch((e: Error) => toast.error(e.message))
  }, [version])

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      api<Paginated<Item>>(`/api/items?${query}`)
        .then((data) => !cancelled && setResult({ key, list: data }))
        .catch((e: Error) => !cancelled && setResult({ key, error: e.message }))
    }, 300)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [query, key])

  async function toggleStatus(item: Item, reason?: string) {
    try {
      await api(`/api/items/${item.id}`, 'PUT', { ...item, is_active: !item.is_active, deactivation_reason: reason })
      toast.success('Status barang diubah.')
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal mengubah status.')
    }
  }

  async function askToggle(item: Item) {
    if (item.is_active) {
      const reason = await askReason(`Nonaktifkan ${item.name}?`)
      if (reason) await toggleStatus(item, reason)
    } else if (await confirmAction(`Aktifkan ${item.name}?`, 'Barang bisa ditransaksikan lagi.', 'Ya, aktifkan')) {
      await toggleStatus(item)
    }
  }

  const cards = [
    { label: 'Total Barang', value: summary?.total, status: '', icon: Package, color: 'bg-blue-50 text-blue-600' },
    { label: 'Stok Minimum', value: summary?.low_stock, status: 'low', icon: TriangleAlert, color: 'bg-orange-50 text-orange-600' },
    { label: 'Stok Habis', value: summary?.empty_stock, status: 'empty', icon: PackageX, color: 'bg-red-50 text-red-600' },
    { label: 'Nonaktif', value: summary?.inactive, status: 'inactive', icon: Ban, color: 'bg-slate-100 text-slate-600' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader icon={Package} title="Master Barang" description="Kelola data barang dan pantau stok terkini"
        action={isOwner && (
          <Button className="h-11 px-5 shadow-lg shadow-blue-600/25" onClick={() => setEditing('new')}><Plus /> Tambah Barang</Button>
        )} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ status, ...card }) => (
          <StatCard key={card.label} {...card} active={status !== '' && filters.status === status} onClick={() => filter({ status })} />
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-10 rounded-xl pl-9" placeholder="Cari kode atau nama barang..." aria-label="Cari barang"
              value={filters.search} onChange={(e) => filter({ search: e.target.value })} />
          </div>
          <Select value={filters.status || 'all'} onValueChange={(v) => filter({ status: v === 'all' ? '' : v })}>
            <SelectTrigger className="w-44 rounded-xl data-[size=default]:h-10" aria-label="Status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="low">Stok Minimum</SelectItem>
              <SelectItem value="empty">Stok Habis</SelectItem>
              <SelectItem value="inactive">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.unit || 'all'} onValueChange={(v) => filter({ unit: v === 'all' ? '' : v })}>
            <SelectTrigger className="w-40 rounded-xl data-[size=default]:h-10" aria-label="Satuan"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Satuan</SelectItem>
              {summary?.units.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
            </SelectContent>
          </Select>
          {filtered && <Button variant="ghost" onClick={() => setFilters(empty)}><X /> Reset</Button>}
        </div>

        {result?.key !== key ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !list?.data.length ? (
          <div className="flex flex-col items-center gap-2 py-14 text-sm text-muted-foreground">
            <PackageX className="size-8" />{result.error ?? 'Barang tidak ditemukan.'}
          </div>
        ) : (
          <Table className="[&_td]:px-5 [&_th]:px-5">
            <TableHeader>
              <TableRow className="bg-slate-50 text-xs uppercase">
                <TableHead>Barang</TableHead><TableHead>Stok</TableHead>
                <TableHead>Status</TableHead><TableHead>Alasan Nonaktif</TableHead><TableHead className="w-px text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.map((item) => {
                const status = statusOf(item)
                return (
                  <TableRow key={item.id} className="hover:bg-blue-50/50">
                    <TableCell className="py-3">
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.item_code}</p>
                    </TableCell>
                    <TableCell>
                      <p className={`tabular-nums ${status.text}`}><b className="text-base">{formatQty(item.current_stock)}</b> <span className="text-xs">{item.unit}</span></p>
                    </TableCell>
                    <TableCell><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.badge}`}>{status.label}</span></TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground" title={item.deactivation_reason ?? ''}>{item.deactivation_reason ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="hover:bg-blue-100 hover:text-primary" aria-label={`Aksi untuk ${item.name}`}><Ellipsis /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuItem onSelect={() => setDetail(item)}><Eye /> Detail</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => navigate(`/transactions?item=${item.id}`)}><History /> Riwayat</DropdownMenuItem>
                          {isOwner && <>
                            <DropdownMenuItem onSelect={() => setEditing(item)}><Pencil /> Edit</DropdownMenuItem>
                            <DropdownMenuItem disabled={item.is_active && Number(item.current_stock) > 0} onSelect={() => void askToggle(item)}>
                              {item.is_active ? <><Ban /> {Number(item.current_stock) > 0 ? 'Nonaktifkan (stok ada)' : 'Nonaktifkan'}</> : <><CircleCheck /> Aktifkan</>}
                            </DropdownMenuItem>
                          </>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}

        {list && (
          <div className="flex items-center justify-between gap-3 border-t p-4 text-sm text-muted-foreground">
            <span>{list.total} barang · halaman {list.current_page} dari {list.last_page}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => filter({ page: filters.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={filters.page >= list.last_page} onClick={() => filter({ page: filters.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        )}
      </div>

      {editing && <ItemFormDialog item={editing === 'new' ? null : editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); refresh() }} />}

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{detail?.name}</DialogTitle></DialogHeader>
          {detail && <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-muted-foreground">Kode</dt><dd>{detail.item_code}</dd>
            <dt className="text-muted-foreground">Stok saat ini</dt><dd>{formatQty(detail.current_stock)} {detail.unit}</dd>
            <dt className="text-muted-foreground">Stok minimum</dt><dd>{formatQty(detail.minimum_stock)} {detail.unit}</dd>
            <dt className="text-muted-foreground">Status</dt><dd>{statusOf(detail).label}</dd>
            {detail.deactivation_reason && <><dt className="text-muted-foreground">Alasan nonaktif</dt><dd>{detail.deactivation_reason}</dd></>}
          </dl>}
        </DialogContent>
      </Dialog>

    </div>
  )
}
