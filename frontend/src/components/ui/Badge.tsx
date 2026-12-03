import type { ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'primary' | 'warning' | 'error'

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-chip text-muted',
  primary: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-error-soft text-error',
}

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-sm px-[9px] py-1 text-label font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
