import type { ReactNode } from 'react'
import { CircleAlert, Info, TriangleAlert } from 'lucide-react'

export type BannerTone = 'info' | 'warning' | 'error'

const tones: Record<BannerTone, { box: string; icon: typeof Info }> = {
  info: { box: 'bg-primary-soft text-primary', icon: Info },
  warning: { box: 'bg-warning-soft text-warning', icon: TriangleAlert },
  error: { box: 'bg-error-soft text-error', icon: CircleAlert },
}

export function Banner({
  tone = 'info',
  title,
  children,
  actions,
  className = '',
}: {
  tone?: BannerTone
  title?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  const { box, icon: Icon } = tones[tone]
  return (
    <div role={tone === 'info' ? 'note' : 'alert'} className={`flex gap-3 rounded-md p-4 ${box} ${className}`}>
      <Icon size={18} strokeWidth={1.75} aria-hidden className="mt-px shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-body">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="flex flex-col gap-1">{children}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-start gap-2">{actions}</div>}
    </div>
  )
}
