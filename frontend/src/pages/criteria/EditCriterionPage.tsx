import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, TextArea, TextInput } from '../../components/ui/Field'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Id } from '../../data/types'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { assignmentLabel, periodLabels, pluralize } from '../../utils/format'

/** MOCK-021 · Editar criterio */
export function EditCriterionPage() {
  const { assignment, criteria, units } = useSubjectPage('Editar criterio', { section: 'criteria' })
  const { updateCriterion, deleteCriterion, notify } = useGradeBook()
  const { criterionId } = useParams()
  const navigate = useNavigate()
  const criterion = criteria.find((c) => c.id === criterionId)

  const [code, setCode] = useState(criterion?.code ?? '')
  const [description, setDescription] = useState(criterion?.description ?? '')
  const [unitIds, setUnitIds] = useState<Id[]>(() => units.filter((u) => criterion && u.criterionIds.includes(criterion.id)).map((u) => u.id))
  const [errors, setErrors] = useState<{ code?: string; description?: string }>({})
  const [deleting, setDeleting] = useState(false)

  if (!criterion) return <Navigate to={paths.criteria(assignment.id)} replace />
  const back = paths.criteria(assignment.id)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    const trimmed = code.trim()
    if (!trimmed) next.code = 'Escribe el código del criterio.'
    else if (criteria.some((c) => c.id !== criterion.id && c.code.toLowerCase() === trimmed.toLowerCase())) {
      next.code = `Ya existe un criterio con el código ${trimmed} en esta asignatura.`
    }
    if (!description.trim()) next.description = 'Escribe el nombre del criterio.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    updateCriterion(criterion.id, { code: trimmed, description: description.trim() }, unitIds)
    notify(`Criterio ${trimmed} guardado`)
    navigate(back)
  }

  return (
    <>
      <PageHeading title="Editar criterio" description={`${criterion.code} · ${criterion.description}`} chip={assignmentLabel(assignment)} />
      <Card className="max-w-3xl p-6">
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <Field label="Código" hint="Código oficial del criterio, p. ej. 3.1." error={errors.code}>
            {(p) => (
              <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={code} onChange={(e) => setCode(e.target.value)} className="max-w-xs" />
            )}
          </Field>
          <Field label="Nombre del criterio" error={errors.description}>
            {(p) => (
              <TextArea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            )}
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-body font-semibold text-ink">Unidades asociadas</legend>
            <p className="text-label text-muted">Determinan a partir de qué unidades se calcula la nota de este criterio.</p>
            {units.length === 0 ? (
              <p className="text-body text-muted">La asignatura aún no tiene unidades.</p>
            ) : (
              <div className="flex flex-col divide-y divide-line rounded-md border border-line">
                {units.map((u) => (
                  <label key={u.id} className="flex cursor-pointer items-center gap-3 px-3.5 py-3 hover:bg-sidebar">
                    <input
                      type="checkbox"
                      checked={unitIds.includes(u.id)}
                      onChange={() => setUnitIds((ids) => (ids.includes(u.id) ? ids.filter((x) => x !== u.id) : [...ids, u.id]))}
                      className="size-4 accent-primary"
                    />
                    <span className="text-body text-ink">
                      <span className="font-semibold">Unidad {u.order}</span> · {u.name}
                      <span className="text-muted"> · {u.isDraft ? 'borrador' : periodLabels[u.evaluationPeriod]}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            <p className={`text-body ${unitIds.length === 0 ? 'font-semibold text-warning-strong' : 'text-muted'}`}>
              {unitIds.length === 0
                ? 'Sin unidad asociada: este criterio no contará en la nota hasta que lo vincules.'
                : pluralize(unitIds.length, 'unidad asociada', 'unidades asociadas')}
            </p>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink to={back} variant="secondary">
              Cancelar
            </ButtonLink>
            <Button type="submit">Guardar cambios</Button>
            <Button variant="ghost-danger" className="ml-auto" onClick={() => setDeleting(true)}>
              Eliminar criterio
            </Button>
          </div>
        </form>
      </Card>
      {deleting && (
        <ConfirmDialog
          title="¿Seguro que quieres eliminar este criterio?"
          subject={`${criterion.code} · ${criterion.description}`}
          confirmLabel="Eliminar criterio"
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            deleteCriterion(criterion.id)
            notify(`Criterio ${criterion.code} eliminado`)
            navigate(back)
          }}
        >
          <p>Se eliminarán sus vínculos con las unidades, pero no los instrumentos ni las puntuaciones. Esta acción no se puede deshacer.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
