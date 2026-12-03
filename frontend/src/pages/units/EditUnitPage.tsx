import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { toolsOfUnit } from '../../utils/gradeCalculator'
import { assignmentLabel, pluralize } from '../../utils/format'
import { UnitForm } from './UnitForm'

/** MOCK-016 · Editar unidad (also reached from "Preparar" on a draft) */
export function EditUnitPage() {
  const { assignment, units, criteria, tools } = useSubjectPage('Editar unidad', { section: 'units' })
  const { updateUnit, deleteUnit, notify } = useGradeBook()
  const { unitId } = useParams()
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const unit = units.find((u) => u.id === unitId)

  if (!unit) return <Navigate to={paths.units(assignment.id)} replace />
  const unitTools = toolsOfUnit(unit.id, tools)
  const back = `${paths.units(assignment.id)}?period=${unit.evaluationPeriod}`

  return (
    <>
      <PageHeading
        title="Editar unidad"
        description={`Unidad ${unit.order} · ${unit.name}`}
        chip={assignmentLabel(assignment)}
      />
      <UnitForm
        key={unit.id}
        initial={{
          name: unit.name,
          evaluationPeriod: unit.evaluationPeriod,
          criterionIds: unit.criterionIds,
          isDraft: unit.isDraft,
        }}
        criteria={criteria}
        submitLabel="Guardar cambios"
        cancelTo={back}
        note={
          <Banner tone="info">
            {unitTools.length > 0
              ? `Esta unidad tiene ${pluralize(unitTools.length, 'instrumento', 'instrumentos')}. Se conservan con sus puntuaciones y las notas se recalcularán al guardar.`
              : 'Esta unidad aún no tiene instrumentos. Añádelos desde Unidades e instrumentos.'}
          </Banner>
        }
        onSubmit={(v) => {
          updateUnit(unit.id, v)
          notify('Unidad guardada')
          navigate(`${paths.units(assignment.id)}?period=${v.evaluationPeriod}`)
        }}
        extra={
          <Button variant="ghost-danger" onClick={() => setDeleting(true)}>
            Eliminar unidad…
          </Button>
        }
      />
      {deleting && (
        <ConfirmDialog
          title="¿Seguro que quieres eliminar esta unidad?"
          subject={`Unidad ${unit.order} · ${unit.name}`}
          confirmLabel="Eliminar unidad"
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            deleteUnit(unit.id)
            notify('Unidad eliminada')
            navigate(back)
          }}
        >
          <p>
            Se eliminarán sus {pluralize(unitTools.length, 'instrumento', 'instrumentos')} y todas sus puntuaciones, y sus
            criterios perderán el vínculo con ella. Esta acción no se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
