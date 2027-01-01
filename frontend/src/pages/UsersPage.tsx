import { useEffect, useState, type FormEvent } from 'react'
import { Ban, CircleCheck, Pencil, Plus, Users } from 'lucide-react'
import { toast } from 'sonner'
import PageHeader from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth, type User } from '@/features/auth/auth-context'
import { api, ApiError } from '@/lib/api'
import { confirmAction } from '@/lib/confirm'

const fields = [
  { name: 'name', label: 'Nama', type: 'text' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'password', label: 'Password', type: 'password' },
] as const

function UserForm({ user, onClose, onSaved }: { user: User | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: user?.name ?? '', email: user?.email ?? '', password: '',
    role: user?.role ?? 'staff', is_active: user?.is_active ?? true,
  })
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      await api(user ? `/api/users/${user.id}` : '/api/users', user ? 'PUT' : 'POST', form)
      toast.success('Pengguna disimpan.')
      onSaved()
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.errors)
      toast.error(e instanceof Error ? e.message : 'Gagal menyimpan.')
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{user ? 'Edit pengguna' : 'Tambah pengguna'}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          {fields.map(({ name, label, type }) => (
            <div key={name} className="space-y-1">
              <Label htmlFor={name}>{label}{name === 'password' && user && ' (kosongkan jika tidak diganti)'}</Label>
              <Input id={name} type={type} autoComplete="new-password" required={name !== 'password' || !user}
                minLength={name === 'password' ? 8 : undefined}
                value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
              {errors[name] && <p className="text-sm text-destructive">{errors[name][0]}</p>}
            </div>
          ))}
          <div className={user ? "space-y-1" : "hidden"}>
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as User['role'] })}>
              <SelectTrigger className="w-full" aria-label="Role"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="staff">Staff</SelectItem>
                <SelectItem value="owner">Owner</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && <p className="text-sm text-destructive">{errors.role[0]}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function UsersPage() {
  const me = useAuth().user
  const [users, setUsers] = useState<User[]>()
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState<User | 'new'>()

  useEffect(() => {
    api<User[]>('/api/users').then(setUsers).catch((e: Error) => toast.error(e.message))
  }, [version])

  async function toggle(user: User) {
    const action = user.is_active ? 'Nonaktifkan' : 'Aktifkan'
    if (!(await confirmAction(`${action} ${user.name}?`, 'Riwayat transaksinya tetap tersimpan.', 'Ya, lanjutkan'))) return
    try {
      await api(`/api/users/${user.id}`, 'PUT', { ...user, is_active: !user.is_active })
      toast.success('Status pengguna diubah.')
      setVersion((v) => v + 1)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal mengubah status.')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={Users} title="Pengguna" description="Kelola akun owner dan staff"
        action={<Button className="h-11 px-5" onClick={() => setEditing('new')}><Plus /> Tambah Pengguna</Button>} />

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        {!users ? <p className="py-14 text-center text-sm text-muted-foreground">Memuat...</p> : (
          <Table className="[&_td]:px-5 [&_th]:px-5">
            <TableHeader>
              <TableRow className="bg-slate-50 text-xs uppercase">
                <TableHead>Pengguna</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead>
                <TableHead className="w-px text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell><p className="font-semibold">{u.name}</p><p className="text-xs text-muted-foreground">{u.email}</p></TableCell>
                  <TableCell>{u.role === 'owner' ? 'Owner' : 'Staff'}</TableCell>
                  <TableCell>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {u.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => setEditing(u)}><Pencil /></Button>
                    <Button variant="ghost" size="icon" disabled={u.id === me?.id}
                      aria-label={u.is_active ? 'Nonaktifkan' : 'Aktifkan'} onClick={() => void toggle(u)}>
                      {u.is_active ? <Ban /> : <CircleCheck />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {editing && <UserForm user={editing === 'new' ? null : editing} onClose={() => setEditing(undefined)}
        onSaved={() => { setEditing(undefined); setVersion((v) => v + 1) }} />}
    </div>
  )
}
