import { useState, type FormEvent } from 'react'
import { ArrowRight, Box, ChartColumn, Eye, EyeOff, FileText, LoaderCircle, Lock, Mail, ShieldCheck, Users } from 'lucide-react'
import illustration from '@/assets/login-illustration.png'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/features/auth/auth-context'

const features = [
  { icon: ChartColumn, label: 'Pantau stok terkini' },
  { icon: ShieldCheck, label: 'Riwayat transaksi lengkap' },
  { icon: FileText, label: 'Laporan bulanan' },
]

export default function LoginPage() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [help, setHelp] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password, remember)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.')
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border bg-white shadow-sm lg:h-[min(680px,calc(100dvh-2rem))] lg:min-h-[560px] lg:grid-cols-2">
        <section className="hidden min-h-0 flex-col bg-[#deeafe] text-slate-900 lg:flex">
          <div className="space-y-3 p-8 pb-0">
            <div className="flex items-center gap-3">
              <Box className="size-10 text-primary" />
              <p className="font-semibold">Inventory Management<br /><span className="font-normal">Toko ATK</span></p>
            </div>
            <h2 className="text-2xl font-bold leading-tight">Kelola stok lebih rapi dan efisien</h2>
            <p className="text-slate-600">Catat barang masuk dan keluar, pantau stok menipis, dan buat laporan dengan mudah.</p>
            <ul className="space-y-2">
              {features.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span className="rounded-full bg-white/70 p-2 text-primary"><Icon className="size-5" /></span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <img src={illustration} alt="" className="min-h-0 w-full flex-1 object-contain object-bottom" />
        </section>

        <section className="flex flex-col justify-center gap-4 p-6 sm:px-12">
          <div className="space-y-2 text-center">
            <Box className="mx-auto size-12 text-primary" />
            <h1 className="text-2xl font-bold text-slate-900">Selamat datang</h1>
            <p className="text-muted-foreground">Masuk ke akun Anda untuk melanjutkan</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Label htmlFor="email" className="sr-only">Email</Label>
              <Mail className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input id="email" type="email" placeholder="Alamat email" autoComplete="username" required
                className="h-11 pl-11" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="relative">
              <Label htmlFor="password" className="sr-only">Password</Label>
              <Lock className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="Password"
                autoComplete="current-password" required className="h-11 px-11"
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPassword ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
              </button>
            </div>

            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
                <Label htmlFor="remember">Ingat saya</Label>
              </div>
              <button type="button" className="font-medium text-primary hover:underline"
                onClick={() => setHelp('Minta owner toko untuk mereset password Anda.')}>
                Lupa password?
              </button>
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="h-11 w-full" disabled={submitting}>
              Masuk
              {submitting ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
            </Button>
          </form>

          <Button type="button" variant="outline" className="h-11"
            onClick={() => setHelp('Hubungi owner toko untuk bantuan akun.')}>
            <Users /> Hubungi administrator
          </Button>
          {help && <p role="status" className="text-center text-sm text-muted-foreground">{help}</p>}
        </section>
      </div>
    </main>
  )
}
