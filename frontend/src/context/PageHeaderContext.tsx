import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export interface Breadcrumb {
  label: string
  to?: string
}

/**
 * Context bar indicator (top-right).
 * - `synced`: changes persist on confirm → "Guardado y sincronizado · 10:42"
 * - `manual`: screens that only persist on "Guardar cambios" (gradebook, criteria) → "Cambios solo al guardar"
 */
export type SyncMode = 'synced' | 'manual'

interface PageHeader {
  breadcrumbs: Breadcrumb[]
  sync: SyncMode | null
}

interface PageHeaderContextValue extends PageHeader {
  setHeader: (header: PageHeader) => void
}

const PageHeaderContext = createContext<PageHeaderContextValue | null>(null)

export function PageHeaderProvider({ children }: { children: ReactNode }) {
  const [header, setHeader] = useState<PageHeader>({ breadcrumbs: [], sync: null })
  const value = useMemo(() => ({ ...header, setHeader }), [header])
  return <PageHeaderContext.Provider value={value}>{children}</PageHeaderContext.Provider>
}

export function usePageHeaderState(): PageHeaderContextValue {
  const ctx = useContext(PageHeaderContext)
  if (!ctx) throw new Error('usePageHeaderState must be used inside <PageHeaderProvider>')
  return ctx
}

/** Called by each page to populate the breadcrumbs and sync indicator of the MainLayout. */
export function usePageHeader(breadcrumbs: Breadcrumb[], sync: SyncMode | null = 'synced'): void {
  const { setHeader } = usePageHeaderState()
  const key = JSON.stringify({ breadcrumbs, sync })
  useEffect(() => {
    setHeader(JSON.parse(key) as PageHeader)
  }, [key, setHeader])
}
