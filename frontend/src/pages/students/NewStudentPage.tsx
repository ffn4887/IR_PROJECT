import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { assignmentLabel, studentFullName } from '../../utils/format'
import { StudentForm } from './StudentForm'

/** MOCK-012 · Añadir estudiante */
export function NewStudentPage() {
  const { assignment } = useSubjectPage('Añadir estudiante', { section: 'students' })
  const { addStudents, notify } = useGradeBook()
  const navigate = useNavigate()
  const label = assignmentLabel(assignment)

  return (
    <>
      <PageHeading title="Añadir estudiante" description="Añade un estudiante a este grupo de forma manual." chip={label} />
      <StudentForm
        initial={{ name: '', surname: '', code: '' }}
        codeRequired={false}
        note={`Se añadirá solo a ${label}. El alumnado de otros grupos no se modifica.`}
        submitLabel="Añadir estudiante"
        cancelTo={paths.students(assignment.id)}
        onSubmit={(v) => {
          addStudents(assignment.id, [{ name: v.name, surname: v.surname, code: v.code || undefined }])
          notify(`${studentFullName(v)} se ha añadido al grupo`)
          navigate(paths.students(assignment.id))
        }}
      />
    </>
  )
}
