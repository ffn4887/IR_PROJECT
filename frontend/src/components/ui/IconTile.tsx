import type { LucideIcon } from 'lucide-react'

/** 40×40 soft-green tile with a 22px icon (subject and section cards). */
export function IconTile({ icon: Icon, size = 40 }: { icon: LucideIcon; size?: 36 | 40 }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"
      style={{ width: size, height: size }}
    >
      <Icon size={size === 40 ? 22 : 18} strokeWidth={1.75} aria-hidden />
    </div>
  )
}
