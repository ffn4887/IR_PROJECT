import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, CloudCheck, Menu } from 'lucide-react'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Breadcrumb, SyncMode } from '../../context/PageHeaderContext'
import { formatTime } from '../../utils/format'

export function Breadcrumbs({ items }: { items: Breadcrumb[] }) {
  return (
    <nav aria-label="Migas de pan" className="min-w-0">
      <ol className="flex items-center gap-2.5 overflow-hidden">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 && (
                <li aria-hidden className="shrink-0 text-muted">
                  <ChevronRight size={14} />
                </li>
              )}
              <li className="truncate text-body">
                {isLast || !item.to ? (
                  <span aria-current={isLast ? 'page' : undefined} className="font-semibold text-ink">
                    {item.label}
                  </span>
                ) : (
                  <Link to={item.to} className="text-primary hover:underline">
                    {item.label}
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

export function SyncIndicator({ mode }: { mode: SyncMode }) {
  const { lastSavedAt } = useGradeBook()
  const text = mode === 'synced' ? `Guardado y sincronizado · ${formatTime(lastSavedAt)}` : 'Cambios solo al guardar'
  return (
    <div role="status" className="flex shrink-0 items-center gap-2.5 text-label text-muted">
      <CloudCheck size={18} strokeWidth={1.75} aria-hidden className="text-primary" />
      <span className="hidden sm:inline">{text}</span>
    </div>
  )
}

interface ContextBarProps {
  breadcrumbs: Breadcrumb[]
  sync: SyncMode | null
  onOpenMenu: () => void
}

/** Top bar of the main workspace: breadcrumbs (left) and save/sync indicator (right). */
export function ContextBar({ breadcrumbs, sync, onOpenMenu }: ContextBarProps) {
  return (
    <header className="flex h-context-bar shrink-0 items-center justify-between gap-5 border-b border-line bg-surface px-5 lg:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menú"
          className="-ml-1 cursor-pointer rounded-md p-1.5 text-ink hover:bg-primary-soft lg:hidden"
        >
          <Menu size={20} aria-hidden />
        </button>
        <Breadcrumbs items={breadcrumbs} />
      </div>
      {sync && <SyncIndicator mode={sync} />}
    </header>
  )
}
