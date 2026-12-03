import { Link } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeading } from '../../components/layout/PageHeading'
import { useAcademicYear, useGradeBook } from '../../context/GradeBookContext'
import { usePageHeader } from '../../context/PageHeaderContext'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { assignmentLabel } from '../../utils/format'

export function TeacherAvatar({ name, surname, picture, size = 64 }: { name: string; surname: string; picture: string | null; size?: number }) {
  if (picture) return <img src={picture} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  return (
    <div style={{ width: size, height: size }} aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-chip text-section font-semibold text-ink">
      {`${name[0] ?? ''}${surname[0] ?? ''}`.toUpperCase()}
    </div>
  )
}

/** MOCK-026 · UC-004 */
export function ProfilePage() {
  const { teacher, logout, myAssignments } = useGradeBook()
  const { year } = useAcademicYear()
  usePageHeader([{ label: 'Mi perfil' }])
  if (!teacher) return null
  const mine = myAssignments.filter((a) => a.academicYear === year)

  const rows: [string, string][] = [
    ['Nombre', teacher.name],
    ['Apellidos', teacher.surname],
    ['Correo docente', teacher.email],
    ['Foto de perfil', teacher.profilePicture ? 'Con foto' : 'Sin foto · Opcional'],
  ]

  return (
    <>
      <PageHeading title="Mi perfil" description="Consulta tus datos docentes y las asignaturas que impartes." chip={formatAcademicYear(year)} />
      <Card className="flex max-w-[930px] flex-col gap-6 p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <TeacherAvatar name={teacher.name} surname={teacher.surname} picture={teacher.profilePicture} />
          <h2 className="text-card-title font-semibold text-ink">Información personal</h2>
        </div>
        <dl className="grid gap-y-4 sm:grid-cols-[220px_1fr]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-body-lg text-muted">{k}</dt>
              <dd className="text-body-lg font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <h2 className="text-section font-semibold text-ink">Asignaturas que imparte · {formatAcademicYear(year)}</h2>
        <div className="rounded-md border border-line bg-subtle p-4">
          {mine.length === 0 ? (
            <p className="text-body text-muted">No impartes asignaturas en este curso académico.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {mine.map((a) => (
                <li key={a.id}>
                  <Link to={paths.subject(a.id)} className="text-body-lg text-ink hover:text-primary hover:underline">{assignmentLabel(a)}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink to={paths.editProfile}>Editar perfil</ButtonLink>
          <Button variant="secondary" className="text-danger" onClick={logout}>Cerrar sesión</Button>
        </div>
      </Card>
    </>
  )
}
