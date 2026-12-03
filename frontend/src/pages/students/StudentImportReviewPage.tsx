import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { parseCsv, separatorLabels, type SeparatorChoice } from '../../utils/csv'
import { assignmentLabel, pluralize } from '../../utils/format'
import { analyseStudentCsv, type RowStatus } from './studentImport'

const choices: SeparatorChoice[] = ['auto', ',', ';', '\t']

const statusText: Record<RowStatus, string> = { new: 'Nuevo · Se añadirá', duplicate: 'Duplicado · Se ignorará', error: 'Error' }
const statusClass: Record<RowStatus, string> = { new: 'text-muted', duplicate: 'text-warning', error: 'text-error' }

/** MOCK-011 · Revisar alumnado del CSV */
export function StudentImportReviewPage() {
  const { assignment, students } = useSubjectPage('Revisar CSV de alumnado', { section: 'students' })
  const { studentImport, setStudentImport, addStudents, notify, data } = useGradeBook()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initial = (choices as string[]).includes(params.get('sep') ?? '') ? (params.get('sep') as SeparatorChoice) : 'auto'
  const [choice, setChoice] = useState<SeparatorChoice>(initial)

  const pending = studentImport?.assignmentId === assignment.id ? studentImport : null
  const parsed = useMemo(() => (pending ? parseCsv(pending.text, choice) : null), [pending, choice])
  const analysis = useMemo(
    () => (parsed ? analyseStudentCsv(parsed, students, data.students) : null),
    [parsed, students, data.students],
  )

  if (!pending || !parsed || !analysis) return <Navigate to={paths.students(assignment.id)} replace />

  const counts = { new: 0, duplicate: 0, error: 0 }
  analysis.rows.forEach((r) => counts[r.status]++)
  const detected = separatorLabels[parsed.separator].toLowerCase()

  const finish = () => {
    setStudentImport(null)
    navigate(paths.students(assignment.id))
  }

  const importNew = () => {
    const rows = analysis.rows.filter((r) => r.status === 'new')
    addStudents(assignment.id, rows.map((r) => ({ name: r.name, surname: r.surname, code: r.code || undefined })))
    notify(`${pluralize(rows.length, 'estudiante importado', 'estudiantes importados')}`)
    finish()
  }

  return (
    <>
      <PageHeading
        title="Revisar alumnado del CSV"
        description="2. Comprueba el formato y cada estudiante antes de confirmar. Aún no se ha importado nada."
        chip={assignmentLabel(assignment)}
      />
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-card-title font-semibold break-all text-ink">{pending.fileName}</h2>
          <p className="text-body text-muted">
            UTF-8 · {pluralize(parsed.rows.length, 'registro detectado', 'registros detectados')} · Destino:{' '}
            {assignmentLabel(assignment)}
          </p>
        </div>

        <SegmentedControl
          label="Separador"
          value={choice}
          onChange={setChoice}
          options={choices.map((c) => ({
            value: c,
            label: c === 'auto' ? `Automático${choice === 'auto' ? ` · Detectado: ${detected}` : ''}` : separatorLabels[c],
          }))}
        />

        {analysis.recognised === null ? (
          <Banner tone="error" title="No se reconocen las columnas del archivo">
            <p>
              El CSV debe tener las columnas «nombre» y «apellidos» (o «Alumno/a» con el formato «Apellidos, Nombre»). Prueba
              otro separador o cambia el archivo. No se importará nada.
            </p>
          </Banner>
        ) : (
          <>
            <p className="text-body-lg font-semibold text-ink">
              Vista previa · Columnas reconocidas: {analysis.recognised.join(', ')}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-2 text-left">
                <thead className="text-label font-semibold text-muted uppercase">
                  <tr className="bg-primary-soft">
                    <th scope="col" className="rounded-l-md px-3.5 py-3">Nombre</th>
                    <th scope="col" className="px-3.5 py-3">Apellidos</th>
                    <th scope="col" className="px-3.5 py-3">Identificador</th>
                    <th scope="col" className="rounded-r-md px-3.5 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.rows.map((r, i) => (
                    <tr key={i} className="text-body-lg">
                      <td className="rounded-l-md border-y border-l border-line px-3.5 py-3 font-semibold text-ink">{r.name || '—'}</td>
                      <td className="border-y border-line px-3.5 py-3 text-ink">{r.surname || '—'}</td>
                      <td className="border-y border-line px-3.5 py-3 text-muted">{r.code || 'Automático'}</td>
                      <td className={`rounded-r-md border-y border-r border-line px-3.5 py-3 text-body ${statusClass[r.status]}`}>
                        {statusText[r.status]}
                        {r.reason && r.status !== 'new' ? ` · ${r.reason}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-body-lg text-muted">
              {pluralize(counts.new, 'nuevo', 'nuevos')} · {pluralize(counts.duplicate, 'duplicado', 'duplicados')} ·{' '}
              {pluralize(counts.error, 'error', 'errores')}. El grupo pasará de {students.length} a{' '}
              {students.length + counts.new} estudiantes.
            </p>
            <p className="text-body-lg text-muted">
              Sólo se añadirán estudiantes nuevos. Los datos del grupo actual no se modificarán.
            </p>
          </>
        )}

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={finish}>
            Cancelar
          </Button>
          <Button variant="secondary" onClick={finish}>
            Cambiar archivo
          </Button>
          <Button disabled={counts.new === 0} onClick={importNew}>
            Importar {pluralize(counts.new, 'estudiante', 'estudiantes')}
          </Button>
        </div>
      </Card>
    </>
  )
}
