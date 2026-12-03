import { useState, type FormEvent, type ReactNode } from 'react'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, TextInput } from '../../components/ui/Field'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Id } from '../../data/types'

export interface StudentValues {
  name: string
  surname: string
  code: string
}

/** Shared form of MOCK-012 / MOCK-013. */
export function StudentForm({
  initial,
  studentId,
  codeRequired,
  note,
  submitLabel,
  cancelTo,
  onSubmit,
  extra,
}: {
  initial: StudentValues
  /** Student being edited (excluded from the unique-code check). */
  studentId?: Id
  codeRequired: boolean
  note: ReactNode
  submitLabel: string
  cancelTo: string
  onSubmit: (values: StudentValues) => void
  extra?: ReactNode
}) {
  const { data } = useGradeBook()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<keyof StudentValues, string>>>({})

  const set = (key: keyof StudentValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!values.name.trim()) next.name = 'Escribe el nombre del estudiante.'
    if (!values.surname.trim()) next.surname = 'Escribe los apellidos del estudiante.'
    const code = values.code.trim()
    if (codeRequired && !code) next.code = 'El identificador no puede quedar vacío.'
    else if (code && data.students.some((s) => s.id !== studentId && s.code.toLowerCase() === code.toLowerCase())) {
      next.code = `El identificador ${code} ya pertenece a otro estudiante. Usa uno distinto.`
    }
    setErrors(next)
    if (Object.keys(next).length === 0) onSubmit({ name: values.name.trim(), surname: values.surname.trim(), code })
  }

  return (
    <Card className="max-w-2xl p-6">
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nombre" error={errors.name}>
            {(p) => (
              <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={values.name} onChange={set('name')} placeholder="Ej.: Lucía" autoComplete="off" />
            )}
          </Field>
          <Field label="Apellidos" error={errors.surname}>
            {(p) => (
              <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={values.surname} onChange={set('surname')} placeholder="Ej.: Torres Gil" autoComplete="off" />
            )}
          </Field>
        </div>
        <Field
          label={codeRequired ? 'Identificador' : 'Identificador (opcional)'}
          hint={codeRequired ? 'Código único del estudiante, p. ej. A009.' : 'Si lo dejas vacío se asignará uno automáticamente.'}
          error={errors.code}
        >
          {(p) => (
            <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={values.code} onChange={set('code')} placeholder="Ej.: A009" className="max-w-xs" autoComplete="off" />
          )}
        </Field>
        <p className="rounded-md bg-primary-soft p-4 text-body text-primary">{note}</p>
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
