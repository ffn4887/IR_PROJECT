import { useState } from 'react'
import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { BookOpen, Plus } from 'lucide-react'
import { PageHeading } from '../../components/layout/PageHeading'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { SelectInput } from '../../components/ui/Field'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useGradeBook } from '../../context/GradeBookContext'
import type { AssessmentTool, EvaluationPeriod, Unit } from '../../data/types'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { toolsOfUnit, unitTotalPoints } from '../../utils/gradeCalculator'
import {
  assignmentLabel,
  classificationLabels,
  periodLabels,
  periods,
  pluralize,
  typeLabels,
} from '../../utils/format'
import { usePeriodParam } from './usePeriodParam'

/** MOCK-014 · Unidades e instrumentos */
export function UnitsPage() {
  const { assignment, units, criteria, tools } = useSubjectPage('Unidades e instrumentos')
  const { deleteUnit, deleteTool, notify } = useGradeBook()
  const [period, setPeriod] = usePeriodParam()
  const [, setParams] = useSearchParams()
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null)
  const [deletingTool, setDeletingTool] = useState<AssessmentTool | null>(null)

  const active = units.filter((u) => !u.isDraft && u.evaluationPeriod === period)
  const drafts = units.filter((u) => u.isDraft)
  const toolCount = active.reduce((n, u) => n + toolsOfUnit(u.id, tools).length, 0)
  const codeOf = (id: string) => criteria.find((c) => c.id === id)?.code
  const periodQuery = `?period=${period}`

  return (
    <>
      <PageHeading title="Unidades e instrumentos" description="Organiza lo que enseñas y cómo lo evalúas." chip={assignmentLabel(assignment)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SelectInput
            aria-label="Evaluación"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value as EvaluationPeriod)
              setParams({ period: e.target.value }, { replace: true })
            }}
            className="w-44"
          >
            {periods.map((p) => (
              <option key={p} value={p}>
                {periodLabels[p]}
              </option>
            ))}
          </SelectInput>
          <Badge>
            {pluralize(active.length, 'unidad', 'unidades')} · {pluralize(toolCount, 'instrumento', 'instrumentos')}
          </Badge>
        </div>
        <ButtonLink to={`${paths.newUnit(assignment.id)}${periodQuery}`} icon={Plus}>
          Crear unidad
        </ButtonLink>
      </div>

      {active.length === 0 && (
        <EmptyState
          icon={BookOpen}
          title={`No hay unidades en la ${periodLabels[period]}`}
          action={
            <ButtonLink to={`${paths.newUnit(assignment.id)}${periodQuery}`} icon={Plus} variant="secondary">
              Crear unidad
            </ButtonLink>
          }
        >
          Crea una unidad, vincúlale criterios y añade los instrumentos con los que la evaluarás.
        </EmptyState>
      )}

      {active.map((unit) => {
        const unitTools = toolsOfUnit(unit.id, tools)
        const total = unitTotalPoints(unit.id, tools)
        const codes = unit.criterionIds.map(codeOf).filter(Boolean)
        const hasExtra = unitTools.some((t) => t.classification === 'EXTRA')
        const hasDummy = unitTools.some((t) => t.classification === 'DUMMY')
        return (
          <Card key={unit.id} className="overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-caption font-semibold text-primary uppercase">Unidad {unit.order}</span>
                <h2 className="text-section font-semibold text-ink">{unit.name}</h2>
                <div className="flex flex-wrap items-center gap-3 text-body text-muted">
                  Criterios vinculados
                  {codes.length > 0 ? (
                    <Badge tone="primary">{codes.join(' · ')}</Badge>
                  ) : (
                    <span className="font-semibold text-warning-strong">Sin criterios vinculados</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge>{total} puntos</Badge>
                <Link to={paths.editUnit(assignment.id, unit.id)} className="text-body-lg font-semibold text-primary hover:underline">
                  Editar
                </Link>
                <button type="button" onClick={() => setDeletingUnit(unit)} className="cursor-pointer text-body-lg font-semibold text-danger hover:underline">
                  Eliminar
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead className="bg-chip text-body font-semibold text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Instrumento</th>
                    <th scope="col" className="px-4 py-3">Tipo</th>
                    <th scope="col" className="px-4 py-3">Clasificación</th>
                    <th scope="col" className="px-4 py-3">Máximo</th>
                    <th scope="col" className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {unitTools.map((t) => (
                    <tr key={t.id} className="border-t border-line text-body-lg">
                      <td className="px-4 py-3.5 font-semibold text-ink">{t.name}</td>
                      <td className="px-4 py-3.5 text-muted">{typeLabels[t.type]}</td>
                      <td className="px-4 py-3.5 font-semibold text-ink">{classificationLabels[t.classification]}</td>
                      <td className="px-4 py-3.5 text-muted">{t.maxPoints} puntos</td>
                      <td className="px-4 py-3.5 text-body">
                        <Link to={`${paths.editTool(assignment.id, t.id)}${periodQuery}`} className="text-primary hover:underline">
                          Editar
                        </Link>
                        <span className="text-muted"> · </span>
                        <button type="button" onClick={() => setDeletingTool(t)} className="cursor-pointer text-primary hover:underline">
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                  {unitTools.length === 0 && (
                    <tr className="border-t border-line">
                      <td colSpan={5} className="px-4 py-5 text-body text-muted">
                        Esta unidad aún no tiene instrumentos. Añade al menos uno obligatorio para poder calcular su nota.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
              <div className="flex flex-col gap-0.5 text-body text-muted">
                <span>Nota de unidad = puntos obtenidos / {total} × 10</span>
                {(hasExtra || hasDummy) && (
                  <span className="text-label">
                    {hasExtra && 'Los instrumentos extra suman puntos sin aumentar el total (máx. 10). '}
                    {hasDummy && 'Los instrumentos dummy no cuentan en la nota.'}
                  </span>
                )}
              </div>
              <ButtonLink to={`${paths.newTool(assignment.id, unit.id)}${periodQuery}`} variant="ghost" icon={Plus}>
                Añadir instrumento
              </ButtonLink>
            </div>
          </Card>
        )
      })}

      {drafts.map((unit) => (
        <div key={unit.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-chip px-5 py-4">
          <div className="flex flex-col gap-1">
            <p className="text-body-lg font-semibold text-ink">
              Unidad {unit.order} · {unit.name}
            </p>
            <p className="text-body text-muted">
              Borrador para {periodLabels[unit.evaluationPeriod]} · {draftSummary(toolsOfUnit(unit.id, tools).length, unit.criterionIds.length)}
            </p>
          </div>
          <ButtonLink to={paths.editUnit(assignment.id, unit.id)} variant="secondary">
            Preparar
          </ButtonLink>
        </div>
      ))}

      {deletingUnit && (
        <ConfirmDialog
          title="¿Seguro que quieres eliminar esta unidad?"
          subject={`Unidad ${deletingUnit.order} · ${deletingUnit.name}`}
          confirmLabel="Eliminar unidad"
          onCancel={() => setDeletingUnit(null)}
          onConfirm={() => {
            deleteUnit(deletingUnit.id)
            notify('Unidad eliminada')
            setDeletingUnit(null)
          }}
        >
          <p>
            Se eliminarán sus {pluralize(toolsOfUnit(deletingUnit.id, tools).length, 'instrumento', 'instrumentos')} y todas
            sus puntuaciones, y sus criterios perderán el vínculo con ella. Las notas se recalcularán. Esta acción no se puede
            deshacer.
          </p>
        </ConfirmDialog>
      )}
      {deletingTool && (
        <ConfirmDialog
          title="¿Seguro que quieres eliminar este instrumento?"
          subject={`${deletingTool.name} · ${deletingTool.maxPoints} puntos`}
          confirmLabel="Eliminar instrumento"
          onCancel={() => setDeletingTool(null)}
          onConfirm={() => {
            deleteTool(deletingTool.id)
            notify('Instrumento eliminado')
            setDeletingTool(null)
          }}
        >
          <p>Se eliminarán sus puntuaciones y se recalcularán las notas de la unidad. Esta acción no se puede deshacer.</p>
        </ConfirmDialog>
      )}
      <Outlet />
    </>
  )
}

function draftSummary(toolCount: number, criterionCount: number): string {
  if (toolCount === 0 && criterionCount === 0) return 'Sin instrumentos ni criterios'
  const toolsText = toolCount === 0 ? 'Sin instrumentos' : pluralize(toolCount, 'instrumento', 'instrumentos')
  const criteriaText = criterionCount === 0 ? 'sin criterios' : pluralize(criterionCount, 'criterio', 'criterios')
  return `${toolsText} · ${criteriaText}`
}
