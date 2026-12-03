import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { assignmentLabel, studentFullName } from '../../utils/format'
import { StudentForm } from './StudentForm'

/** MOCK-013 · Editar estudiante */
export function EditStudentPage() {
  const { assignment, students } = useSubjectPage('Editar estudiante', { section: 'students' })
  const { updateStudent, removeStudent, notify } = useGradeBook()
  const { studentId } = useParams()
  const navigate = useNavigate()
  const [removing, setRemoving] = useState(false)
  const student = students.find((s) => s.id === studentId)
  const label = assignmentLabel(assignment)

  if (!student) return <Navigate to={paths.students(assignment.id)} replace />

  return (
    <>
      <PageHeading title="Editar estudiante" description={studentFullName(student)} chip={label} />
      <StudentForm
        key={student.id}
        initial={{ name: student.name, surname: student.surname, code: student.code }}
        studentId={student.id}
        codeRequired
        note="Los cambios se guardan conservando sus puntuaciones y resultados."
        submitLabel="Guardar cambios"
        cancelTo={paths.students(assignment.id)}
        onSubmit={(v) => {
          updateStudent(student.id, v)
          notify('Datos del estudiante guardados')
          navigate(paths.students(assignment.id))
        }}
        extra={
          <Button variant="ghost-danger" onClick={() => setRemoving(true)}>
            Quitar del grupo…
          </Button>
        }
      />
      {removing && (
        <ConfirmDialog
          title="¿Quitar a este estudiante del grupo?"
          subject={`${studentFullName(student)} · ${label}`}
          confirmLabel="Quitar del grupo"
          onCancel={() => setRemoving(false)}
          onConfirm={() => {
            removeStudent(assignment.id, student.id)
            notify(`${studentFullName(student)} se ha quitado del grupo`)
            navigate(paths.students(assignment.id))
          }}
        >
          <p>
            Se eliminarán su matrícula y sus notas en este grupo. Sus datos en otros grupos no se modificarán. Esta acción no
            se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
