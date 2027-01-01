import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { confirmAction } from '@/lib/confirm'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatQty, toDecimal } from '@/features/items/types'
import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/auth-context'
import { getPending, sendTransaction } from './pending'
import { uuid, type Transaction } from './types'

type Option = { id: number; item_code: string; name: string; unit: string; current_stock: string }
type Props = { original: Transaction | null; onClose: () => void; onSaved: () => void }
const today = new Date().toLocaleDateString('en-CA')

export default function TransactionFormDialog({ original, onClose, onSaved }: Props) {
  const [key] = useState(uuid)
  const userId = useAuth().user!.id
  const [items, setItems] = useState<Option[]>([])
  const [form, setForm] = useState({
    item_id: original ? String(original.item.id) : '',
    kind: original ? (original.type.endsWith('OUT') ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT') : 'IN',
    quantity: '', partner: '', correction_reason: '', notes: '', date: today,
  })
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setConfirming(false) }
  const item = items.find((i) => String(i.id) === form.item_id)

  useEffect(() => {
    if (!original) api<Option[]>('/api/items/options').then(setItems).catch((e: Error) => setError(e.message))
  }, [original])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!form.item_id) return setError('Pilih barang terlebih dahulu.')
    setConfirming(true)
    const kind = kinds.find(([v]) => v === form.kind)?.[1]
    const unit = original?.item.unit ?? item?.unit
    const name = original?.item.name ?? item?.name
    const ok = await confirmAction('Simpan transaksi?', `${kind}: ${formatQty(form.quantity)} ${unit} ${name}, tanggal ${original ? today : form.date}. Transaksi tidak bisa diubah atau dihapus.`)
    if (!ok) return setConfirming(false)

    setSaving(true)
    setError('')
    const opening = form.kind === 'OPENING'
    try {
      await sendTransaction(userId, { key, summary: `${kind}: ${formatQty(form.quantity)} ${unit} ${name}`, body: {
        item_id: Number(form.item_id),
        type: opening ? 'ADJUSTMENT_IN' : form.kind,
        quantity: form.quantity,
        reason: original ? 'CORRECTION' : opening ? 'OPENING_STOCK' : null,
        corrects_transaction_id: original?.id ?? null,
        correction_reason: original ? form.correction_reason : null,
        supplier_name: form.kind === 'IN' ? form.partner : null,
        destination: form.kind === 'OUT' ? form.partner : null,
        notes: form.notes,
        transaction_date: original ? null : form.date,
        known_corrections: original ? (original.corrections?.length ?? 0) : null,
      } })
      toast.success('Transaksi disimpan.')
      onSaved()
    } catch (e) {
      if (getPending(userId)) {
        toast.error('Status transaksi belum pasti. Gunakan tombol Kirim ulang.')
        return onSaved()
      }
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.')
      setSaving(false)
      setConfirming(false)
    }
  }

  const kinds = original
    ? [['ADJUSTMENT_IN', 'Tambah stok'], ['ADJUSTMENT_OUT', 'Kurangi stok']]
    : [['IN', 'Barang masuk'], ['OUT', 'Barang keluar'], ['OPENING', 'Stok awal']]

  return (
    <Dialog open={!confirming} onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={(e) => e.preventDefault()} aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{original ? `Koreksi ${original.transaction_number}` : 'Catat transaksi'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          {!!original?.corrections?.length && (
            <p className="rounded-lg bg-orange-50 p-3 text-sm text-orange-800">
              Transaksi ini sudah dikoreksi: {original.corrections.map((c) => c.transaction_number).join(', ')}. Pastikan tidak mengoreksi dua kali.
            </p>
          )}
          {original ? (
            <p className="rounded-lg bg-muted p-3 text-sm">
              {original.item.name}, tercatat {formatQty(original.quantity)} {original.item.unit}. Isi selisihnya saja.
              Contoh: tercatat keluar 20, seharusnya 15, maka tambah stok 5.
            </p>
          ) : (
            <div className="space-y-1">
              <Label>Barang</Label>
              <Select value={form.item_id} onValueChange={(v) => set({ item_id: v })}>
                <SelectTrigger className="w-full" aria-label="Barang"><SelectValue placeholder="Pilih barang" /></SelectTrigger>
                <SelectContent>
                  {items.map((i) => <SelectItem key={i.id} value={String(i.id)}>{i.item_code} · {i.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {item && <p className="text-xs text-muted-foreground">Stok saat ini: {formatQty(item.current_stock)} {item.unit}</p>}
            </div>
          )}
          <div className="space-y-1">
            <Label>Jenis</Label>
            <Select value={form.kind} onValueChange={(v) => set({ kind: v })}>
              <SelectTrigger className="w-full" aria-label="Jenis"><SelectValue /></SelectTrigger>
              <SelectContent>{kinds.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="quantity">Jumlah</Label>
            <Input id="quantity" type="text" inputMode="decimal" required pattern="[0-9]+([.][0-9]{1,2})?" title="Isi angka, maksimal 2 desimal" value={form.quantity}
              onChange={(e) => { const v = toDecimal(e.target.value); if (v !== null) set({ quantity: v }) }} />
          </div>
          {!original && (
            <div className="space-y-1">
              <Label htmlFor="date">Tanggal transaksi</Label>
              <Input id="date" type="date" required max={today} value={form.date} onChange={(e) => set({ date: e.target.value })} />
            </div>
          )}
          {(form.kind === 'IN' || form.kind === 'OUT') && (
            <div className="space-y-1">
              <Label htmlFor="partner">{form.kind === 'IN' ? 'Supplier' : 'Tujuan'} (opsional)</Label>
              <Input id="partner" maxLength={150} value={form.partner} onChange={(e) => set({ partner: e.target.value })} />
            </div>
          )}
          {original && (
            <div className="space-y-1">
              <Label htmlFor="why">Alasan koreksi</Label>
              <Input id="why" required maxLength={255} value={form.correction_reason} onChange={(e) => set({ correction_reason: e.target.value })} />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="notes">Catatan (opsional)</Label>
            <Input id="notes" maxLength={1000} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
