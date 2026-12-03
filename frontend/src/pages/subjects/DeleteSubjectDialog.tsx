import { ConfirmDialog } from '../../components/ui/Modal'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Assignment } from '../../data/types'
import { formatAcademicYear } from '../../lib/academicYear'
import { assignmentLabel } from '../../utils/format'

/** MOCK-009 · UC-009 */
export function DeleteSubjectDialog({ assignment, onClose, onDeleted }: { assignment: Assignment; onClose: () => void; onDeleted?: () => void }) {
  const { deleteAssignment, notify } = useGradeBook()
  return (
    <ConfirmDialog
      title="¿Seguro que quieres eliminar esta asignatura?"
      subject={`${assignmentLabel(assignment)} · ${formatAcademicYear(assignment.academicYear)}`}
      confirmLabel="Eliminar asignatura"
      onCancel={onClose}
      onConfirm={() => {
        deleteAssignment(assignment.id)
        notify(`${assignmentLabel(assignment)} eliminada`)
        onClose()
        onDeleted?.()
      }}
    >
      <p>
        Se eliminarán las unidades, instrumentos y notas de este grupo. Los demás grupos y cursos académicos no se modificarán. Esta
        acción no se puede deshacer.
      </p>
    </ConfirmDialog>
  )
}
