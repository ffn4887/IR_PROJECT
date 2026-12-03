import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { IconTile } from './IconTile'

export function EmptyState({ icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      <IconTile icon={icon} />
      <p className="text-section font-semibold text-ink">{title}</p>
      {children && <div className="max-w-md text-body text-muted">{children}</div>}
      {action}
    </div>
  )
}
