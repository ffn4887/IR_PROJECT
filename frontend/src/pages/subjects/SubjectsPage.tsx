import { useState } from 'react'
import { ArrowRight, BookOpen, Calculator, Cpu, Plus, type LucideIcon } from 'lucide-react'
import { PageHeading } from '../../components/layout/PageHeading'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconTile } from '../../components/ui/IconTile'
import { useAcademicYear, useGradeBook } from '../../context/GradeBookContext'
import type { Assignment } from '../../data/types'
import { useTopLevelPage } from '../../hooks/useTopLevelPage'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { groupLabel, normalizeText, pluralize } from '../../utils/format'
import { DeleteSubjectDialog } from './DeleteSubjectDialog'

export function subjectIcon(name: string): LucideIcon {
  const n = normalizeText(name)
  if (n.includes('matem')) return Calculator
  if (n.includes('tecnolog')) return Cpu
  return BookOpen
}

/** MOCK-005 · UC-007 */
export function SubjectsPage() {
  useTopLevelPage([])
  const { myAssignments } = useGradeBook()
  const { year } = useAcademicYear()
  const [deleting, setDeleting] = useState<Assignment | null>(null)
  const list = myAssignments.filter((a) => a.academicYear === year)
  const students = list.reduce((n, a) => n + a.studentIds.length, 0)

  return (
    <>
      <PageHeading title="Mis asignaturas" description="Gestiona tus asignaturas por grupo y curso académico." chip={formatAcademicYear(year)} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-section font-semibold text-ink">Tus asignaturas</h2>
          <Badge>{pluralize(list.length, 'grupo', 'grupos')} · {pluralize(students, 'estudiante', 'estudiantes')}</Badge>
        </div>
        <ButtonLink to={paths.newSubject} icon={Plus}>Añadir asignatura</ButtonLink>
      </div>
      {list.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={`No tienes asignaturas en ${formatAcademicYear(year)}`}
          action={<ButtonLink to={paths.newSubject} icon={Plus}>Añadir asignatura</ButtonLink>}
        >
          Añade la primera asignatura que impartes este curso. Si ya la impartiste antes, podrás copiar su método de evaluación.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <Card key={a.id} className="flex flex-col gap-5 p-6 transition-colors hover:border-primary">
              <div className="flex items-center justify-between gap-3">
                <IconTile icon={subjectIcon(a.subjectName)} />
                <Badge>{groupLabel(a)}</Badge>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-card-title font-semibold text-ink">{a.subjectName}</h3>
                <p className="text-body text-muted">{pluralize(a.studentIds.length, 'estudiante', 'estudiantes')}</p>
              </div>
              <ButtonLink variant="secondary" icon={ArrowRight} to={paths.subject(a.id)} className="self-start">Ver asignatura</ButtonLink>
              <div className="flex gap-[18px]">
                <ButtonLink variant="ghost" to={paths.editSubject(a.id)} aria-label={`Editar ${a.subjectName} ${groupLabel(a)}`}>Editar</ButtonLink>
                <Button variant="ghost" onClick={() => setDeleting(a)} aria-label={`Eliminar ${a.subjectName} ${groupLabel(a)}`}>Eliminar</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {deleting && <DeleteSubjectDialog assignment={deleting} onClose={() => setDeleting(null)} />}
    </>
  )
}
