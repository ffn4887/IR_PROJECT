import { useCallback, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { gradeKey, useAssignmentData, useGradeBook } from '../../context/GradeBookContext'
import { paths } from '../../lib/routes'
import { pluralize } from '../../utils/format'
import { ToolFields, validateTool, type ToolErrors, type ToolValues } from './ToolFields'

/** MOCK-018 · Editar instrumento (modal over Unidades e instrumentos) */
export function EditToolModal() {
  const { assignmentId, toolId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const ctx = useAssignmentData(assignmentId)
  const { data, updateTool, deleteTool, notify } = useGradeBook()

  const tool = ctx?.tools.find((t) => t.id === toolId)
  const unit = ctx?.units.find((u) => u.id === tool?.unitId)
  const [values, setValues] = useState<ToolValues | null>(() =>
    tool ? { name: tool.name, type: tool.type, classification: tool.classification, maxPoints: String(tool.maxPoints) } : null,
  )
  const [errors, setErrors] = useState<ToolErrors>({})
  const [deleting, setDeleting] = useState(false)

  const back = `${paths.units(assignmentId ?? '')}?period=${params.get('period') ?? unit?.evaluationPeriod ?? 'FIRST_TERM'}`
  const close = useCallback(() => navigate(back), [navigate, back])

  if (!ctx || !tool || !unit || !values) return <Navigate to={back} replace />

  const scores = ctx.students
    .map((s) => data.grades[gradeKey(s.id, tool.id)])
    .filter((v): v is number => v != null)
  const newMax = Number(values.maxPoints)
  const exceeding = /^\d+$/.test(values.maxPoints.trim()) ? scores.filter((v) => v > newMax).length : 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = validateTool(values)
    if (!next.maxPoints && exceeding > 0) {
      next.maxPoints = `${pluralize(exceeding, 'puntuación registrada supera', 'puntuaciones registradas superan')} ${newMax} puntos. Corrígelas en el cuaderno o usa un máximo mayor.`
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    updateTool(tool.id, { name: values.name.trim(), type: values.type, classification: values.classification, maxPoints: newMax })
    notify('Instrumento guardado')
    close()
  }

  if (deleting) {
    return (
      <ConfirmDialog
        title="¿Seguro que quieres eliminar este instrumento?"
        subject={`${tool.name} · Unidad ${unit.order} · ${unit.name}`}
        confirmLabel="Eliminar instrumento"
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          deleteTool(tool.id)
          notify('Instrumento eliminado')
          close()
        }}
      >
        <p>
          Se {scores.length === 1 ? 'eliminará' : 'eliminarán'} {pluralize(scores.length, 'puntuación', 'puntuaciones')} y se
          recalcularán las notas de la unidad. Esta acción no se puede deshacer.
        </p>
      </ConfirmDialog>
    )
  }

  return (
    <Modal title="Editar instrumento" onClose={close} width={560}>
      <p className="-mt-3 text-body-lg text-muted">
        Unidad {unit.order} · {unit.name}
      </p>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <ToolFields values={values} errors={errors} onChange={setValues} />
        {scores.length > 0 ? (
          <Banner tone="warning">
            Hay {pluralize(scores.length, 'puntuación registrada', 'puntuaciones registradas')} en este instrumento. Si cambias
            la clasificación o el máximo, las notas se recalcularán.
          </Banner>
        ) : (
          <p className="text-body text-muted">
            Puedes añadir, cambiar o eliminar instrumentos durante el curso. Si ya hay notas, revisa el impacto antes de
            confirmar.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit">Guardar cambios</Button>
        </div>
        <Button variant="ghost-danger" size="sm" className="self-start" onClick={() => setDeleting(true)}>
          Eliminar instrumento…
        </Button>
      </form>
    </Modal>
  )
}
