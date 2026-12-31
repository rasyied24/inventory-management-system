import type { LucideIcon } from 'lucide-react'

type Props = { label: string; value?: number; icon: LucideIcon; color: string; active: boolean; onClick: () => void }

export default function StatCard({ label, value, icon: Icon, color, active, onClick }: Props) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`flex items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${active ? 'border-primary ring-2 ring-primary/20' : ''}`}>
      <span className={`rounded-xl p-3 ${color}`}><Icon className="size-5" /></span>
      <span>
        <span className="block text-sm text-muted-foreground">{label}</span>
        <span className="block text-2xl font-bold tabular-nums">{value ?? '—'}</span>
      </span>
    </button>
  )
}
