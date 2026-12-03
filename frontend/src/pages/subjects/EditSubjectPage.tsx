import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, TextInput } from '../../components/ui/Field'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { assignmentLabel } from '../../utils/format'
import { DeleteSubjectDialog } from './DeleteSubjectDialog'
import { SubjectGroupFields, type SubjectFormValues } from './SubjectFields'

/** MOCK-008 · UC-008 (+ MOCK-009) */
export function EditSubjectPage() {
  const { assignment } = useSubjectPage('Editar asignatura')
  const { updateAssignment, notify } = useGradeBook()
  const navigate = useNavigate()
  const [name, setName] = useState(assignment.subjectName)
  const [group, setGroup] = useState<SubjectFormValues>({ stage: assignment.stage, level: assignment.level, groupName: assignment.groupName })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const nameError = name.trim() ? null : 'Escribe el nombre de la asignatura.'
  const groupError = group.groupName.trim() ? null : 'Indica el grupo (p. ej. A).'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (nameError || groupError) return
    const r = updateAssignment(assignment.id, { subjectName: name.trim(), stage: group.stage, level: group.level, groupName: group.groupName.trim() })
    if (!r.ok) return setError(r.error)
    notify('Cambios guardados')
    navigate(paths.subjects)
  }

  return (
    <>
      <PageHeading title="Editar asignatura" description={assignmentLabel(assignment)} chip={formatAcademicYear(assignment.academicYear)} />
      <Card className="max-w-[930px] p-6 sm:p-8">
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
          {error && <Banner tone="error" title="No se han podido guardar los cambios">{error}</Banner>}
          <Field label="Nombre de la asignatura" error={submitted ? nameError : null}>
            {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <SubjectGroupFields values={group} onChange={setGroup} groupError={submitted ? groupError : null} />
          <Banner tone="info">
            Los cambios solo afectan a este grupo en el curso {formatAcademicYear(assignment.academicYear)}. No se sobrescribe la configuración de otros cursos académicos.
          </Banner>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="ghost-danger" onClick={() => setDeleting(true)}>Eliminar asignatura…</Button>
            <div className="flex gap-3">
              <ButtonLink variant="secondary" to={paths.subjects}>Cancelar</ButtonLink>
              <Button type="submit">Guardar cambios</Button>
            </div>
          </div>
        </form>
      </Card>
      {deleting && <DeleteSubjectDialog assignment={assignment} onClose={() => setDeleting(false)} onDeleted={() => navigate(paths.subjects)} />}
    </>
  )
}
