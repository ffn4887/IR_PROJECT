import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { assignmentLabel } from '../../utils/format'
import { ToolFields, validateTool, type ToolErrors, type ToolValues } from './ToolFields'

/** MOCK-017 · Nuevo instrumento */
export function NewToolPage() {
  const { assignment, units } = useSubjectPage('Nuevo instrumento', { section: 'units' })
  const { createTool, notify } = useGradeBook()
  const { unitId } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState<ToolValues>({ name: '', type: 'EXAM', classification: 'MANDATORY', maxPoints: '' })
  const [errors, setErrors] = useState<ToolErrors>({})
  const unit = units.find((u) => u.id === unitId)

  if (!unit) return <Navigate to={paths.units(assignment.id)} replace />
  const back = `${paths.units(assignment.id)}?period=${unit.evaluationPeriod}`

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = validateTool(values)
    setErrors(next)
    if (Object.keys(next).length > 0) return
    createTool({
      unitId: unit.id,
      name: values.name.trim(),
      type: values.type,
      classification: values.classification,
      maxPoints: Number(values.maxPoints),
    })
    notify('Instrumento creado')
    navigate(back)
  }

  return (
    <>
      <PageHeading title="Nuevo instrumento" description={`Unidad ${unit.order} · ${unit.name}`} chip={assignmentLabel(assignment)} />
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <ToolFields values={values} errors={errors} onChange={setValues} />
          <p className="text-body text-muted">
            Puedes añadir, cambiar o eliminar instrumentos durante el curso. Las notas de la unidad se recalculan
            automáticamente.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={back} variant="secondary">
              Cancelar
            </ButtonLink>
            <Button type="submit">Crear instrumento</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
