import { useState, type FormEvent, type ReactNode } from 'react'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, SelectInput, TextInput } from '../../components/ui/Field'
import type { Criterion, EvaluationPeriod, Id } from '../../data/types'
import { periodLabels, periods, pluralize } from '../../utils/format'

export interface UnitValues {
  name: string
  evaluationPeriod: EvaluationPeriod
  criterionIds: Id[]
  isDraft: boolean
}

/** Shared form of MOCK-015 (Nueva unidad) and MOCK-016 (Editar unidad). */
export function UnitForm({
  initial,
  criteria,
  submitLabel,
  cancelTo,
  onSubmit,
  note,
  extra,
}: {
  initial: UnitValues
  criteria: Criterion[]
  submitLabel: string
  cancelTo: string
  onSubmit: (values: UnitValues) => void
  note?: ReactNode
  extra?: ReactNode
}) {
  const [values, setValues] = useState(initial)
  const [error, setError] = useState<string | null>(null)

  const toggle = (id: Id) =>
    setValues((v) => ({
      ...v,
      criterionIds: v.criterionIds.includes(id) ? v.criterionIds.filter((c) => c !== id) : [...v.criterionIds, id],
    }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!values.name.trim()) {
      setError('Escribe el título de la unidad.')
      return
    }
    onSubmit({ ...values, name: values.name.trim() })
  }

  return (
    <Card className="max-w-3xl p-6">
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <Field label="Nombre de la unidad" hint="Escribe el título de la unidad tal y como aparece en tu programación." error={error}>
          {(p) => (
            <TextInput
              id={p.id}
              aria-describedby={p.describedBy}
              invalid={p.invalid}
              value={values.name}
              onChange={(e) => {
                setValues((v) => ({ ...v, name: e.target.value }))
                setError(null)
              }}
              placeholder="Ej.: Geometría en el entorno"
            />
          )}
        </Field>
        <Field label="Evaluación">
          {(p) => (
            <SelectInput
              id={p.id}
              value={values.evaluationPeriod}
              onChange={(e) => setValues((v) => ({ ...v, evaluationPeriod: e.target.value as EvaluationPeriod }))}
              className="max-w-xs"
            >
              {periods.map((period) => (
                <option key={period} value={period}>
                  {periodLabels[period]}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-body font-semibold text-ink">Criterios de evaluación</legend>
          {criteria.length === 0 ? (
            <p className="text-body text-muted">La asignatura aún no tiene criterios. Puedes importarlos desde la pantalla Criterios.</p>
          ) : (
            <div className="flex flex-col divide-y divide-line rounded-md border border-line">
              {criteria.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-start gap-3 px-3.5 py-3 hover:bg-sidebar">
                  <input
                    type="checkbox"
                    checked={values.criterionIds.includes(c.id)}
                    onChange={() => toggle(c.id)}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span className="text-body text-ink">
                    <span className="font-semibold">{c.code}</span> · {c.description}
                  </span>
                </label>
              ))}
            </div>
          )}
          <p className="text-label text-muted">
            {pluralize(values.criterionIds.length, 'criterio seleccionado', 'criterios seleccionados')}. Puedes vincular uno o
            varios.
          </p>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={values.isDraft}
            onChange={(e) => setValues((v) => ({ ...v, isDraft: e.target.checked }))}
            className="mt-0.5 size-4 accent-primary"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-body font-semibold text-ink">Guardar como borrador (aún en preparación)</span>
            <span className="text-label text-muted">Los borradores no cuentan en el cálculo de notas hasta que los prepares.</span>
          </span>
        </label>

        {note}

        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink to={cancelTo} variant="secondary">
            Cancelar
          </ButtonLink>
          <Button type="submit">{submitLabel}</Button>
          {extra && <div className="ml-auto">{extra}</div>}
        </div>
      </form>
    </Card>
  )
}
