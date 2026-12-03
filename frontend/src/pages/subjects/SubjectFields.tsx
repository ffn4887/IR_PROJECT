import { Field, SelectInput, TextInput } from '../../components/ui/Field'
import type { Stage } from '../../data/types'
import { stageLabels, stageMaxLevel } from '../../utils/format'

export interface SubjectFormValues {
  stage: Stage
  level: number
  groupName: string
}

/** Stage / course / group row shared by MOCK-006 and MOCK-008 (ENUM-001, CON-005). */
export function SubjectGroupFields({
  values,
  onChange,
  groupError,
}: {
  values: SubjectFormValues
  onChange: (v: SubjectFormValues) => void
  groupError?: string | null
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-[1.2fr_1fr_0.8fr]">
      <Field label="Etapa educativa">
        {({ id }) => (
          <SelectInput
            id={id}
            value={values.stage}
            onChange={(e) => {
              const stage = e.target.value as Stage
              onChange({ ...values, stage, level: Math.min(values.level, stageMaxLevel[stage]) })
            }}
          >
            {(Object.keys(stageLabels) as Stage[]).map((s) => <option key={s} value={s}>{stageLabels[s]}</option>)}
          </SelectInput>
        )}
      </Field>
      <Field label="Curso">
        {({ id }) => (
          <SelectInput id={id} value={values.level} onChange={(e) => onChange({ ...values, level: Number(e.target.value) })}>
            {Array.from({ length: stageMaxLevel[values.stage] }, (_, i) => i + 1).map((l) => <option key={l} value={l}>{l}.º</option>)}
          </SelectInput>
        )}
      </Field>
      <Field label="Grupo" error={groupError}>
        {({ id, describedBy, invalid }) => (
          <TextInput id={id} aria-describedby={describedBy} invalid={invalid} maxLength={8} placeholder="A" value={values.groupName} onChange={(e) => onChange({ ...values, groupName: e.target.value.toUpperCase() })} />
        )}
      </Field>
    </div>
  )
}
