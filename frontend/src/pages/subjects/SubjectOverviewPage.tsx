import { ArrowRight, BookOpen, ChartNoAxesCombined, Download, GitBranch, ListChecks, Table2, Users, type LucideIcon } from 'lucide-react'
import { PageHeading } from '../../components/layout/PageHeading'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { IconTile } from '../../components/ui/IconTile'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { groupLabel, pluralize } from '../../utils/format'

interface Section {
  title: string
  description: string
  icon: LucideIcon
  to: string
}

function SectionCard({ s }: { s: Section }) {
  return (
    <Card className="flex flex-col gap-4 p-6">
      <IconTile icon={s.icon} size={36} />
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-section font-semibold text-ink">{s.title}</h3>
        <p className="text-body text-muted">{s.description}</p>
      </div>
      <ButtonLink variant="secondary" icon={ArrowRight} to={s.to} className="self-start" aria-label={`Abrir ${s.title}`}>Abrir</ButtonLink>
    </Card>
  )
}

/** MOCK-007 · subject hub (Diagram 3) */
export function SubjectOverviewPage() {
  const { assignment, students } = useSubjectPage('Resumen')
  const id = assignment.id
  const group = groupLabel(assignment)
  const year = formatAcademicYear(assignment.academicYear)

  const planning: Section[] = [
    { title: 'Alumnado', description: `Consulta y gestiona los ${pluralize(students.length, 'estudiante', 'estudiantes')} de la asignatura.`, icon: Users, to: paths.students(id) },
    { title: 'Unidades e instrumentos', description: 'Organiza las unidades y sus actividades de evaluación.', icon: BookOpen, to: paths.units(id) },
    { title: 'Criterios', description: 'Vincula los criterios a las unidades de esta asignatura.', icon: GitBranch, to: paths.criteria(id) },
  ]
  const tracking: Section[] = [
    { title: 'Cuaderno de notas', description: 'Registra las puntuaciones de cada instrumento.', icon: Table2, to: paths.gradebook(id) },
    { title: 'Resultados y desglose', description: 'Revisa las notas y el cálculo de cada estudiante.', icon: ListChecks, to: paths.results(id) },
    { title: 'Estadísticas', description: 'Consulta la distribución de notas del grupo.', icon: ChartNoAxesCombined, to: paths.statistics(id) },
    { title: 'Exportar notas', description: 'Descarga las notas finales de esta asignatura.', icon: Download, to: paths.exportGrades(id) },
  ]

  return (
    <>
      <PageHeading title={assignment.subjectName} description={`${group} · Accede al alumnado, la planificación y la evaluación de esta asignatura.`} chip={year} />
      <div className="flex flex-col items-start gap-3">
        <Badge>{year} · {group} · {pluralize(students.length, 'estudiante', 'estudiantes')}</Badge>
        <p className="text-body text-muted">Todo lo que gestiones aquí pertenece a {assignment.subjectName} · {group}.</p>
      </div>
      <section className="flex flex-col gap-4" aria-labelledby="planning">
        <h2 id="planning" className="text-section font-semibold text-ink">Alumnado y planificación</h2>
        <div className="grid gap-4 md:grid-cols-3">{planning.map((s) => <SectionCard key={s.title} s={s} />)}</div>
      </section>
      <section className="flex flex-col gap-4" aria-labelledby="tracking">
        <h2 id="tracking" className="text-section font-semibold text-ink">Evaluación y seguimiento</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{tracking.map((s) => <SectionCard key={s.title} s={s} />)}</div>
      </section>
    </>
  )
}
