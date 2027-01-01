import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api, ApiError } from '@/lib/api'
import { toDecimal, type Item } from './types'

const fields = [
  { name: 'name', label: 'Nama barang', type: 'text' },
  { name: 'unit', label: 'Satuan (pcs, rim, box)', type: 'text' },
  { name: 'minimum_stock', label: 'Stok minimum', type: 'number' },
] as const

type Props = { item: Item | null; onClose: () => void; onSaved: () => void }

export default function ItemFormDialog({ item, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    name: item?.name ?? '',
    unit: item?.unit ?? '',
    minimum_stock: item ? String(Number(item.minimum_stock)) : '0',
  })
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      await api(item ? `/api/items/${item.id}` : '/api/items', item ? 'PUT' : 'POST', form)
      toast.success(item ? 'Barang diperbarui.' : 'Barang ditambahkan.')
      onSaved()
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.errors)
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.')
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{item ? 'Edit barang' : 'Tambah barang'}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            Kode barang: <b>{item?.item_code ?? 'dibuat otomatis'}</b>
          </p>
          {fields.map(({ name, label, type }) => (
            <div key={name} className="space-y-1">
              <Label htmlFor={name}>{label}</Label>
              <Input id={name} type="text" required inputMode={type === 'number' ? 'decimal' : 'text'}
                pattern={type === 'number' ? '[0-9]+([.][0-9]{1,2})?' : undefined}
                value={form[name]} onChange={(e) => {
                  const v = type === 'number' ? toDecimal(e.target.value) : e.target.value
                  if (v !== null) setForm({ ...form, [name]: v })
                }} />
              {errors[name] && <p className="text-sm text-destructive">{errors[name][0]}</p>}
            </div>
          ))}
          <Button type="submit" className="w-full" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
