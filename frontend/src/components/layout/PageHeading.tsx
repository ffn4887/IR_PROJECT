import type { ReactNode } from 'react'

interface PageHeadingProps {
  title: string
  description?: string
  /** Right-aligned status chip, e.g. "2026 / 2027" or "Matemáticas · 2.º ESO A". */
  chip?: ReactNode
}

/** "Page heading" block of the Figma frames. */
export function PageHeading({ title, description, chip }: PageHeadingProps) {
  return (
    <div className="flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:gap-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-page-title font-semibold text-ink">{title}</h1>
        {description && <p className="text-body-lg text-muted">{description}</p>}
      </div>
      {chip && (
        <span className="shrink-0 rounded-sm bg-chip px-[9px] py-1 text-label font-semibold text-muted">{chip}</span>
      )}
    </div>
  )
}
