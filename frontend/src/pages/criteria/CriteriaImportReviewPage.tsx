import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeading } from '../../components/layout/PageHeading'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Assignment, Criterion } from '../../data/types'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { findColumn, parseCsv, separatorLabels, type ParsedCsv, type SeparatorChoice } from '../../utils/csv'
import { assignmentLabel, normalizeText, pluralize, stageLabels } from '../../utils/format'

const choices: SeparatorChoice[] = ['auto', ',', ';', '\t']

type Status = 'new' | 'exists' | 'error'
interface Row {
  code: string
  description: string
  status: Status
  reason?: string
}

const statusText: Record<Status, string> = { new: 'Nuevo · Se añadirá', exists: 'Ya existe', error: 'Error' }
const statusClass: Record<Status, string> = { new: 'text-muted', exists: 'text-warning', error: 'text-error' }

/** UC-023: maps CSV rows to criteria, filters a catalogue by subject/course and flags existing codes. */
function analyse(csv: ParsedCsv, assignment: Assignment, existing: Criterion[]) {
  const codeCol = findColumn(csv.header, ['codigo', 'código', 'code', 'número', 'numero', 'criterio', 'id'])
  const descCol = findColumn(csv.header, ['descripcion', 'descripción', 'description', 'nombre del criterio', 'nombre'])
  if (codeCol < 0 || descCol < 0) return null
  const subjectCol = findColumn(csv.header, ['asignatura'])
  const courseCol = findColumn(csv.header, ['curso'])

  const subject = normalizeText(assignment.subjectName)
  const stage = normalizeText(stageLabels[assignment.stage])
  const matchesSubject = (v: string) => {
    const n = normalizeText(v)
    return !n || n.includes(subject) || subject.includes(n)
  }
  const matchesCourse = (v: string) => {
    const n = normalizeText(v)
    return !n || n === String(assignment.level) || (n.includes(String(assignment.level)) && (n.includes(stage) || !/[a-z]/.test(n)))
  }

  const existingCodes = new Set(existing.map((c) => c.code.toLowerCase()))
  const seen = new Set<string>()
  let filteredOut = 0
  const rows: Row[] = []
  for (const cells of csv.rows) {
    if (subjectCol >= 0 && !matchesSubject(cells[subjectCol] ?? '')) {
      filteredOut++
      continue
    }
    if (courseCol >= 0 && !matchesCourse(cells[courseCol] ?? '')) {
      filteredOut++
      continue
    }
    const code = (cells[codeCol] ?? '').trim()
    const description = (cells[descCol] ?? '').trim()
    if (!code || !description) rows.push({ code, description, status: 'error', reason: 'Falta código o descripción' })
    else if (existingCodes.has(code.toLowerCase())) rows.push({ code, description, status: 'exists' })
    else if (seen.has(code.toLowerCase())) rows.push({ code, description, status: 'exists', reason: 'Repetido en el archivo' })
    else {
      seen.add(code.toLowerCase())
      rows.push({ code, description, status: 'new' })
    }
  }
  const recognised = ['código', 'descripción']
  if (subjectCol >= 0) recognised.push('asignatura')
  if (courseCol >= 0) recognised.push('curso')
  return { rows, filteredOut, recognised }
}

/** MOCK-020 · Revisar importación CSV de criterios */
export function CriteriaImportReviewPage() {
  const { assignment, criteria } = useSubjectPage('Revisar importación CSV', { section: 'criteria' })
  const { criteriaImport, setCriteriaImport, addCriteria, notify } = useGradeBook()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initial = (choices as string[]).includes(params.get('sep') ?? '') ? (params.get('sep') as SeparatorChoice) : 'auto'
  const [choice, setChoice] = useState<SeparatorChoice>(initial)

  const pending = criteriaImport?.assignmentId === assignment.id ? criteriaImport : null
  const parsed = useMemo(() => (pending ? parseCsv(pending.text, choice) : null), [pending, choice])
  const result = useMemo(() => (parsed ? analyse(parsed, assignment, criteria) : null), [parsed, assignment, criteria])

  if (!pending || !parsed) return <Navigate to={paths.criteria(assignment.id)} replace />

  const finish = () => {
    setCriteriaImport(null)
    navigate(paths.criteria(assignment.id))
  }
  const newRows = result?.rows.filter((r) => r.status === 'new') ?? []
  const existing = result?.rows.filter((r) => r.status === 'exists').length ?? 0
  const detected = separatorLabels[parsed.separator].toLowerCase()

  return (
    <>
      <PageHeading
        title="Revisar importación CSV"
        description="Comprueba los criterios antes de añadirlos a la asignatura. Aún no se ha importado nada."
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

        {!result ? (
          <Banner tone="error" title="No se reconocen las columnas del archivo">
            <p>
              El CSV debe incluir, en la primera fila, las columnas «código» y «descripción». Prueba otro separador o cambia el
              archivo. No se importará nada.
            </p>
          </Banner>
        ) : (
          <>
            <p className="text-body-lg font-semibold text-ink">
              Vista previa · Primera fila como cabecera · Columnas reconocidas: {result.recognised.join(', ')}
            </p>
            {result.filteredOut > 0 && (
              <p className="text-body text-muted">
                Se han omitido {pluralize(result.filteredOut, 'criterio', 'criterios')} de otras asignaturas o cursos del
                catálogo.
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-2 text-left">
                <thead className="text-label font-semibold text-muted uppercase">
                  <tr className="bg-primary-soft">
                    <th scope="col" className="rounded-l-md px-3.5 py-3">Número</th>
                    <th scope="col" className="px-3.5 py-3">Nombre del criterio</th>
                    <th scope="col" className="rounded-r-md px-3.5 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r, i) => (
                    <tr key={i} className="text-body-lg">
                      <td className="rounded-l-md border-y border-l border-line px-3.5 py-3 font-semibold text-ink">{r.code || '—'}</td>
                      <td className="border-y border-line px-3.5 py-3 text-ink">{r.description || '—'}</td>
                      <td className={`rounded-r-md border-y border-r border-line px-3.5 py-3 text-body ${statusClass[r.status]}`}>
                        {statusText[r.status]}
                        {r.reason ? ` · ${r.reason}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {newRows.length === 0 ? (
              <Banner tone="warning">
                {existing > 0
                  ? `Los ${existing} criterios ya existen en la asignatura. No hay nada nuevo que importar. Cambia el archivo o revisa los códigos.`
                  : 'No hay criterios válidos que importar. Cambia el archivo o revisa los códigos.'}
              </Banner>
            ) : (
              <p className="text-body-lg text-muted">
                {pluralize(newRows.length, 'criterio nuevo', 'criterios nuevos')} · {pluralize(existing, 'ya existe', 'ya existen')}.
                Los códigos existentes no se duplicarán ni se modificarán.
              </p>
            )}
          </>
        )}

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={finish}>
            Cancelar
          </Button>
          <Button variant="secondary" onClick={finish}>
            Cambiar archivo
          </Button>
          {newRows.length === 0 ? (
            <Button onClick={finish}>Volver a criterios</Button>
          ) : (
            <Button
              onClick={() => {
                addCriteria(assignment.id, newRows)
                notify(`${pluralize(newRows.length, 'criterio importado', 'criterios importados')}`)
                finish()
              }}
            >
              Importar {pluralize(newRows.length, 'criterio', 'criterios')}
            </Button>
          )}
        </div>
      </Card>
    </>
  )
}
