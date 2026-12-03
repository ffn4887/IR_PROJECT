import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { assignmentLabel } from '../../utils/format'
import { UnitForm } from './UnitForm'
import { usePeriodParam } from './usePeriodParam'

/** MOCK-015 · Nueva unidad */
export function NewUnitPage() {
  const { assignment, criteria } = useSubjectPage('Nueva unidad', { section: 'units' })
  const { createUnit, notify } = useGradeBook()
  const [period] = usePeriodParam()
  const navigate = useNavigate()

  return (
    <>
      <PageHeading
        title="Nueva unidad"
        description="Crea una unidad de esta asignatura y vincúlala a sus criterios de evaluación."
        chip={assignmentLabel(assignment)}
      />
      <UnitForm
        initial={{ name: '', evaluationPeriod: period, criterionIds: [], isDraft: false }}
        criteria={criteria}
        submitLabel="Crear unidad"
        cancelTo={`${paths.units(assignment.id)}?period=${period}`}
        onSubmit={(v) => {
          createUnit({ assignmentId: assignment.id, ...v })
          notify('Unidad creada')
          navigate(`${paths.units(assignment.id)}?period=${v.evaluationPeriod}`)
        }}
      />
    </>
  )
}
