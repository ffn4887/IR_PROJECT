import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { PageHeading } from '../../components/layout/PageHeading'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, SelectInput, TextInput } from '../../components/ui/Field'
import { useAcademicYear, useGradeBook } from '../../context/GradeBookContext'
import { useTopLevelPage } from '../../hooks/useTopLevelPage'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { courseLabel, pluralize } from '../../utils/format'
import { SubjectGroupFields, type SubjectFormValues } from './SubjectFields'

const OTHER = '__other__'

/** MOCK-006 · UC-006 (+ UC-010 copy previous method) */
export function NewSubjectPage() {
  useTopLevelPage([{ label: 'Añadir asignatura' }])
  const { myAssignments, data, createAssignment, notify } = useGradeBook()
  const { year } = useAcademicYear()
  const navigate = useNavigate()

  const previousNames = useMemo(
    () => [...new Set(myAssignments.filter((a) => a.academicYear < year).map((a) => a.subjectName))].sort((a, b) => a.localeCompare(b, 'es')),
    [myAssignments, year],
  )
  const [choice, setChoice] = useState(previousNames[0] ?? OTHER)
  const [otherName, setOtherName] = useState('')
  const [group, setGroup] = useState<SubjectFormValues>({ stage: 'ESO', level: 2, groupName: '' })
  const [copy, setCopy] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const subjectName = (choice === OTHER ? otherName : choice).trim()
  const previous = myAssignments
    .filter((a) => a.academicYear < year && a.subjectName.toLowerCase() === subjectName.toLowerCase() && a.stage === group.stage && a.level === group.level)
    .sort((a, b) => b.academicYear - a.academicYear)[0]
  const counts = previous && (() => {
    const unitIds = new Set(data.units.filter((u) => u.assignmentId === previous.id).map((u) => u.id))
    return {
      units: unitIds.size,
      criteria: data.criteria.filter((c) => c.assignmentId === previous.id).length,
      tools: data.tools.filter((t) => unitIds.has(t.unitId)).length,
    }
  })()

  const nameError = subjectName ? null : 'Escribe el nombre de la asignatura.'
  const groupError = group.groupName.trim() ? null : 'Indica el grupo (p. ej. A).'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (nameError || groupError) return
    const r = createAssignment({ subjectName, stage: group.stage, level: group.level, groupName: group.groupName.trim(), academicYear: year }, copy && previous ? previous.id : undefined)
    if (!r.ok) return setError(r.error)
    notify(copy && previous ? 'Asignatura añadida con el método copiado' : 'Asignatura añadida')
    navigate(paths.subject(r.id!))
  }

  return (
    <>
      <PageHeading title="Añadir asignatura" description={`Reutiliza una asignatura o añade una nueva al curso académico ${formatAcademicYear(year)}.`} chip={formatAcademicYear(year)} />
      <Card className="max-w-[930px] p-6 sm:p-8">
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
          {error && <Banner tone="error" title="No se ha podido añadir">{error}</Banner>}
          <Field label="Nombre de la asignatura" hint="Selecciona una asignatura de cursos anteriores o elige «Otra».">
            {({ id, describedBy }) => (
              <SelectInput id={id} aria-describedby={describedBy} value={choice} onChange={(e) => { setChoice(e.target.value); setCopy(false) }}>
                {previousNames.map((n) => <option key={n} value={n}>{n}</option>)}
                <option value={OTHER}>Otra…</option>
              </SelectInput>
            )}
          </Field>
          {choice === OTHER && (
            <Field label="Nueva asignatura" error={submitted ? nameError : null}>
              {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} placeholder="Ej.: Física y Química" value={otherName} onChange={(e) => setOtherName(e.target.value)} />}
            </Field>
          )}
          <SubjectGroupFields values={group} onChange={(v) => { setGroup(v); setCopy(false) }} groupError={submitted ? groupError : null} />
          {previous && counts && (
            <div className="flex flex-col gap-3 rounded-md border border-line bg-primary-soft p-5">
              <p className="text-section font-semibold text-primary">Método anterior disponible</p>
              <p className="text-body-lg font-semibold text-ink">
                {previous.subjectName} · {courseLabel(previous.stage, previous.level)} · Curso {formatAcademicYear(previous.academicYear)}
              </p>
              <p className="text-body text-ink">
                {pluralize(counts.criteria, 'criterio', 'criterios')} · {pluralize(counts.units, 'unidad', 'unidades')} · {pluralize(counts.tools, 'instrumento', 'instrumentos')}.
                Se copiarán los criterios, sus vínculos, las unidades y los instrumentos. No se copiarán estudiantes ni notas. El grupo no afecta a la coincidencia.
              </p>
              {copy ? (
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-2 text-body font-semibold text-primary"><Check size={18} aria-hidden /> Se aplicará al guardar</span>
                  <Button variant="ghost" onClick={() => setCopy(false)}>No copiar</Button>
                </div>
              ) : (
                <Button variant="secondary" className="self-start" onClick={() => setCopy(true)}>Copiar método de evaluación último</Button>
              )}
            </div>
          )}
          {previous && !copy && <p className="text-body text-muted">Puedes empezar desde cero si prefieres no copiar el método anterior.</p>}
          <div className="flex justify-end gap-3">
            <ButtonLink variant="secondary" to={paths.subjects}>Cancelar</ButtonLink>
            <Button type="submit">Añadir asignatura</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
