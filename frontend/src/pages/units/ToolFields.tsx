import type { AssessmentType, Classification } from '../../data/types'
import { Field, SelectInput, TextInput } from '../../components/ui/Field'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { classificationHints, classificationLabels, typeLabels } from '../../utils/format'

export interface ToolValues {
  name: string
  type: AssessmentType
  classification: Classification
  maxPoints: string
}

export type ToolErrors = Partial<Record<'name' | 'maxPoints', string>>

const classificationOrder: Classification[] = ['DUMMY', 'MANDATORY', 'EXTRA']

/** UC-026 step 3: name required, max points a positive integer. */
export function validateTool(values: ToolValues): ToolErrors {
  const errors: ToolErrors = {}
  if (!values.name.trim()) errors.name = 'Escribe el nombre del instrumento.'
  const text = values.maxPoints.trim()
  if (!/^\d+$/.test(text) || Number(text) <= 0) errors.maxPoints = 'La puntuación máxima debe ser un número entero mayor que 0.'
  return errors
}

/** Fields shared by MOCK-017 (Nuevo instrumento) and MOCK-018 (Editar instrumento). */
export function ToolFields({
  values,
  errors,
  onChange,
}: {
  values: ToolValues
  errors: ToolErrors
  onChange: (values: ToolValues) => void
}) {
  return (
    <>
      <Field label="Nombre del instrumento *" error={errors.name}>
        {(p) => (
          <TextInput
            id={p.id}
            aria-describedby={p.describedBy}
            invalid={p.invalid}
            value={values.name}
            onChange={(e) => onChange({ ...values, name: e.target.value })}
            placeholder="Ej.: Examen"
          />
        )}
      </Field>
      <Field label="Tipo de actividad">
        {(p) => (
          <SelectInput id={p.id} value={values.type} onChange={(e) => onChange({ ...values, type: e.target.value as AssessmentType })}>
            {(Object.keys(typeLabels) as AssessmentType[]).map((t) => (
              <option key={t} value={t}>
                {typeLabels[t]}
              </option>
            ))}
          </SelectInput>
        )}
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="text-body font-semibold text-ink">Clasificación</span>
        <SegmentedControl
          label="Clasificación"
          value={values.classification}
          onChange={(classification) => onChange({ ...values, classification })}
          options={classificationOrder.map((c) => ({ value: c, label: classificationLabels[c], description: classificationHints[c] }))}
        />
      </div>
      <Field label="Puntuación máxima *" hint="Número entero de puntos. Es el peso del instrumento en la unidad." error={errors.maxPoints}>
        {(p) => (
          <TextInput
            id={p.id}
            aria-describedby={p.describedBy}
            invalid={p.invalid}
            inputMode="numeric"
            value={values.maxPoints}
            onChange={(e) => onChange({ ...values, maxPoints: e.target.value })}
            placeholder="Ej.: 70"
            className="max-w-[200px]"
          />
        )}
      </Field>
    </>
  )
}
