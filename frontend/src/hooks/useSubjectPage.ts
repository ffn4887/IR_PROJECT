import { useParams } from 'react-router-dom'
import { useAssignmentData, type AssignmentData } from '../context/GradeBookContext'
import { usePageHeader, type Breadcrumb, type SyncMode } from '../context/PageHeaderContext'
import { assignmentLabel } from '../utils/format'
import { paths } from '../lib/routes'

export type SubjectSection = 'students' | 'units' | 'criteria' | 'results'

const sectionCrumb: Record<SubjectSection, (id: string) => Breadcrumb> = {
  students: (id) => ({ label: 'Alumnado', to: paths.students(id) }),
  units: (id) => ({ label: 'Unidades e instrumentos', to: paths.units(id) }),
  criteria: (id) => ({ label: 'Criterios', to: paths.criteria(id) }),
  results: (id) => ({ label: 'Resultados y desglose', to: paths.results(id) }),
}

/**
 * For screens under /subjects/:assignmentId. Sets the breadcrumbs
 * "Mis asignaturas › Matemáticas · 2.º ESO A › [section ›] title" and returns the
 * assignment data. Always non-null: <SubjectGuard> redirects unknown/foreign subjects.
 */
export function useSubjectPage(title: string, options: { section?: SubjectSection; sync?: SyncMode } = {}): AssignmentData {
  const { assignmentId } = useParams()
  const data = useAssignmentData(assignmentId)
  const crumbs: Breadcrumb[] = [{ label: 'Mis asignaturas', to: paths.subjects }]
  if (data) crumbs.push({ label: assignmentLabel(data.assignment), to: paths.subject(data.assignment.id) })
  if (data && options.section) crumbs.push(sectionCrumb[options.section](data.assignment.id))
  crumbs.push({ label: title })
  usePageHeader(crumbs, options.sync ?? 'synced')
  if (!data) throw new Error('useSubjectPage must be used under <SubjectGuard>')
  return data
}
