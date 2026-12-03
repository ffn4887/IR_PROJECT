import type { ReactNode } from 'react'

export interface SegmentOption<T extends string> {
  value: T
  label: ReactNode
  description?: ReactNode
}

/** Row of toggle buttons (separators, classification…). Rich options render as cards. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'md',
}: {
  label: string
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  size?: 'md' | 'sm'
}) {
  const rich = options.some((o) => o.description)
  return (
    <div role="radiogroup" aria-label={label} className={rich ? 'grid gap-3 sm:grid-cols-3' : 'flex flex-wrap gap-2'}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={[
              'cursor-pointer border text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary',
              rich ? 'flex flex-col gap-1 rounded-md p-3.5' : `rounded-sm ${size === 'sm' ? 'h-8 px-3' : 'h-9 px-3.5'}`,
              selected ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-ink hover:bg-sidebar',
            ].join(' ')}
          >
            <span className="text-body font-semibold">{o.label}</span>
            {o.description && <span className={`text-label ${selected ? 'text-primary' : 'text-muted'}`}>{o.description}</span>}
          </button>
        )
      })}
    </div>
  )
}
