import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = { icon: LucideIcon; title: string; description: string; action?: ReactNode }

export default function PageHeader({ icon: Icon, title, description, action }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className="rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 p-3 text-white shadow-lg shadow-blue-600/25">
        <Icon className="size-6" />
      </span>
      <div className="mr-auto">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  )
}
