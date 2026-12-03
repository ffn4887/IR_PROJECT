import { usePageHeader, type Breadcrumb, type SyncMode } from '../context/PageHeaderContext'
import { paths } from '../lib/routes'

/** Breadcrumbs for screens outside a subject: "Mis asignaturas › …" or "Mi perfil › …". */
export function useTopLevelPage(trail: Breadcrumb[], sync: SyncMode | null = 'synced') {
  usePageHeader([{ label: 'Mis asignaturas', to: paths.subjects }, ...trail], sync)
}

export { paths }
