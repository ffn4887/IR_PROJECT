import { Fragment, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight, BookOpen, CircleCheck, Users } from 'lucide-react'
import { useGradeBook } from '../../context/GradeBookContext'
import type { AssessmentTool, GradeMap, Unit } from '../../data/types'
import { gradeKey } from '../../data/types'
import { Badge } from '../../components/ui/Badge'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { SelectInput } from '../../components/ui/Field'
import { PageHeading } from '../../components/layout/PageHeading'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { paths } from '../../lib/routes'
import {
  Fraction,
  studentBreakdown,
  unitGrade,
  unitTotalPoints,
  unitsInScope,
  validatePoints,
  type GradeResult,
} from '../../utils/gradeCalculator'
import { assignmentLabel, classificationLabels, formatGrade, pluralize, scopeLabels, studentFullName } from '../../utils/format'
import { ScopeSelect, useScope } from './shared'

type ResultFilter = 'all' | 'pass' | 'fail' | 'pending'

const filterLabels: Record<ResultFilter, string> = {
  all: 'Todos',
  pass: 'Aprobados (≥ 5)',
  fail: 'Suspensos (< 5)',
  pending: 'Pendientes',
}

/** Filters use the unrounded value (MOCK-022 info box). */
function matchesFilter(result: GradeResult, filter: ResultFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'pending') return result.status === 'pending'
  if (result.status !== 'ok') return false
  const passed = result.value.compare(Fraction.of(5)) >= 0
  return filter === 'pass' ? passed : !passed
}

function FilterSelect({ label, value, onChange }: { label: string; value: ResultFilter; onChange: (f: ResultFilter) => void }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <SelectInput
        aria-label={`Filtrar por ${label}`}
        value={value}
        onChange={(e) => onChange(e.target.value as ResultFilter)}
        className="w-28 [&_select]:h-8 [&_select]:rounded-sm [&_select]:text-label"
      >
        <option value="all">{label}</option>
        {(['pass', 'fail', 'pending'] as const).map((f) => (
          <option key={f} value={f}>
            {label}: {filterLabels[f]}
          </option>
        ))}
      </SelectInput>
      <span className="text-caption font-normal text-muted">/ 10 · {filterLabels[value].split(' ')[0]}</span>
    </div>
  )
}

function GradeCell({ result, emphasis = false }: { result: GradeResult; emphasis?: boolean }) {
  if (result.status === 'ok') {
    return <span className={`text-grade font-semibold ${emphasis ? 'text-ink' : 'text-primary-deep'}`}>{formatGrade(result)}</span>
  }
  if (result.status === 'pending') {
    return (
      <span className="flex flex-col items-center leading-tight text-warning">
        <span className="text-grade font-semibold">—</span>
        <span className="text-micro">{emphasis ? 'Pendiente' : `Falta ${result.missing.map((m) => m.toLowerCase()).join(', ')}`}</span>
      </span>
    )
  }
  return <span className="text-muted">—</span>
}

export function GradebookPage() {
  const data = useSubjectPage('Cuaderno de notas', { sync: 'manual' })
  const { saveGrades, notify } = useGradeBook()
  const { assignment, students, calc } = data
  const [scope, setScope] = useScope()
  const [unitFilter, setUnitFilter] = useState<string>('all')
  const [filters, setFilters] = useState<Record<string, ResultFilter>>({})
  /** Raw text of edited cells only, keyed by gradeKey. */
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [showErrors, setShowErrors] = useState(false)
  const tableRef = useRef<HTMLTableElement>(null)

  const scopedUnits = useMemo(() => unitsInScope(calc.units, calc.tools, scope), [calc, scope])
  const visibleUnits = unitFilter === 'all' ? scopedUnits : scopedUnits.filter((u) => u.id === unitFilter)
  const toolsByUnit = useMemo(() => {
    const map = new Map<string, AssessmentTool[]>()
    for (const u of scopedUnits) map.set(u.id, calc.tools.filter((t) => t.unitId === u.id))
    return map
  }, [scopedUnits, calc.tools])
  const toolMap = useMemo(() => new Map(calc.tools.map((t) => [t.id, t])), [calc.tools])

  // Validation of every edited cell.
  const validation = useMemo(() => {
    const out: Record<string, ReturnType<typeof validatePoints>> = {}
    for (const [key, raw] of Object.entries(drafts)) {
      const tool = toolMap.get(key.split(':')[1])
      if (tool) out[key] = validatePoints(raw, tool.maxPoints)
    }
    return out
  }, [drafts, toolMap])

  // Live grades: saved values + valid drafts. Invalid drafts count as pending until fixed.
  const liveGrades: GradeMap = useMemo(() => {
    const next = { ...calc.grades }
    for (const [key, v] of Object.entries(validation)) next[key] = v.valid ? v.value : null
    return next
  }, [calc.grades, validation])
  const liveCalc = useMemo(() => ({ ...calc, grades: liveGrades }), [calc, liveGrades])

  const changes = useMemo(() => {
    const out: GradeMap = {}
    for (const [key, v] of Object.entries(validation)) {
      if (v.valid && (calc.grades[key] ?? null) !== v.value) out[key] = v.value
    }
    return out
  }, [validation, calc.grades])

  const invalidKeys = Object.entries(validation)
    .filter(([, v]) => !v.valid)
    .map(([k]) => k)
  const dirty = Object.keys(changes).length > 0 || invalidKeys.length > 0
  const blockerDialog = useUnsavedChanges(dirty)

  const pendingCount = students.reduce(
    (n, s) =>
      n +
      visibleUnits.reduce(
        (m, u) =>
          m +
          (toolsByUnit.get(u.id) ?? []).filter((t) => t.classification === 'MANDATORY' && liveGrades[gradeKey(s.id, t.id)] == null && !invalidKeys.includes(gradeKey(s.id, t.id))).length,
        0,
      ),
    0,
  )

  const rows = students
    .map((student) => ({
      student,
      final: studentBreakdown(student.id, liveCalc, scope).final,
      units: new Map(scopedUnits.map((u) => [u.id, unitGrade(student.id, u, calc.tools, liveGrades)])),
    }))
    .filter((row) =>
      Object.entries(filters).every(([col, f]) =>
        matchesFilter(col === 'final' ? row.final : (row.units.get(col) ?? { status: 'na' }), f),
      ),
    )

  const firstInvalid = invalidKeys[0]
  const firstInvalidMessage = (() => {
    if (!firstInvalid) return null
    const [studentId, toolId] = firstInvalid.split(':')
    const student = students.find((s) => s.id === studentId)
    const tool = toolMap.get(toolId)
    const unit = scopedUnits.find((u) => u.id === tool?.unitId)
    if (!student || !tool) return null
    const raw = drafts[firstInvalid]
    const reason = /^\d+$/.test(raw.trim()) ? `${raw} supera el máximo de ${tool.maxPoints}` : `«${raw}» no es un entero entre 0 y ${tool.maxPoints}`
    return `${student.name} · ${tool.name} U${unit?.order ?? ''}: ${reason}.`
  })()

  /** First issue of a row, shown under the student's name ("Revisar proyecto", "Falta proyecto"). */
  const rowNote = (studentId: string): string | null => {
    for (const u of visibleUnits) {
      for (const t of toolsByUnit.get(u.id) ?? []) {
        const key = gradeKey(studentId, t.id)
        if (validation[key] && !validation[key].valid) return `Revisar ${t.name.toLowerCase()}`
        if (t.classification === 'MANDATORY' && liveGrades[key] == null) return `Falta ${t.name.toLowerCase()}`
      }
    }
    return null
  }

  const setCell = (key: string, raw: string) => {
    setDrafts((d) => {
      const saved = calc.grades[key]
      if (raw.trim() === (saved == null ? '' : String(saved))) {
        const rest = { ...d }
        delete rest[key]
        return rest
      }
      return { ...d, [key]: raw }
    })
  }

  const focusCell = (row: number, col: number) => {
    tableRef.current?.querySelector<HTMLInputElement>(`input[data-row="${row}"][data-col="${col}"]`)?.focus()
  }

  const onCellKeyDown = (e: KeyboardEvent<HTMLInputElement>, key: string, row: number, col: number) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      focusCell(e.shiftKey ? row - 1 : row + 1, col)
    } else if (e.key === 'Escape') {
      setCell(key, calc.grades[key] == null ? '' : String(calc.grades[key]))
      ;(e.target as HTMLInputElement).blur()
    }
  }

  const save = () => {
    if (invalidKeys.length > 0) {
      setShowErrors(true)
      const el = tableRef.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')
      el?.focus()
      return
    }
    saveGrades(changes)
    setDrafts({})
    setShowErrors(false)
    notify(`${pluralize(Object.keys(changes).length, 'puntuación guardada', 'puntuaciones guardadas')}`)
  }

  const heading = (
    <PageHeading
      title="Cuaderno de notas"
      description="Introduce puntos. Salesianos GradeBook hace el cálculo, a la vista."
      chip={assignmentLabel(assignment)}
    />
  )

  if (students.length === 0) {
    return (
      <>
        {heading}
        <EmptyState
          icon={Users}
          title="Todavía no hay alumnado en este grupo"
          action={<ButtonLink to={paths.students(assignment.id)}>Ir a Alumnado</ButtonLink>}
        >
          Añade estudiantes o impórtalos desde un CSV de Séneca para empezar a registrar puntuaciones.
        </EmptyState>
      </>
    )
  }

  let colIndex = 0
  const columnIndex = new Map<string, number>()
  for (const u of visibleUnits) for (const t of toolsByUnit.get(u.id) ?? []) columnIndex.set(t.id, colIndex++)

  return (
    <>
      {heading}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SelectInput aria-label="Unidades" value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className="w-56">
            <option value="all">Todas las unidades</option>
            {scopedUnits.map((u) => (
              <option key={u.id} value={u.id}>
                U{u.order} · {u.name}
              </option>
            ))}
          </SelectInput>
          <ScopeSelect
            value={scope}
            onChange={(s) => {
              setScope(s)
              setUnitFilter('all')
              setFilters({})
            }}
            className="w-44"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink variant="secondary" icon={ArrowRight} to={`${paths.results(assignment.id)}${scope === 'FIRST_TERM' ? '' : `?period=${scope}`}`}>
            Ver resultados
          </ButtonLink>
          <Button onClick={save} disabled={!dirty}>
            Guardar cambios
          </Button>
        </div>
      </div>

      <div className="-mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className={`flex items-center gap-2 text-body ${dirty ? 'text-primary' : 'text-muted'}`}>
          <CircleCheck size={18} aria-hidden />
          {dirty
            ? `Cambios sin guardar${invalidKeys.length ? ' · Revisa el valor marcado' : ''}`
            : 'Todas las puntuaciones están guardadas'}
        </p>
        <div className="flex gap-2" aria-live="polite">
          {pendingCount > 0 && <Badge tone="warning">{pluralize(pendingCount, 'falta', 'faltan')}</Badge>}
          {invalidKeys.length > 0 && (
            <Badge tone="error">{pluralize(invalidKeys.length, 'valor no válido', 'valores no válidos')}</Badge>
          )}
        </div>
      </div>

      {showErrors && invalidKeys.length > 0 && (
        <Banner tone="error" title="No se ha guardado nada">
          Corrige los valores marcados en rojo: los puntos deben ser enteros entre 0 y el máximo del instrumento.
        </Banner>
      )}

      {scopedUnits.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={`No hay unidades evaluables en la ${scopeLabels[scope].toLowerCase()}`}
          action={<ButtonLink to={paths.units(assignment.id)}>Ir a Unidades e instrumentos</ButtonLink>}
        >
          Las unidades en borrador o sin instrumentos obligatorios no aparecen en el cuaderno.
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table ref={tableRef} className="w-full border-collapse text-body">
              <thead>
                <tr className="bg-primary-deep text-label font-semibold uppercase text-surface">
                  <th scope="col" className="sticky left-0 z-10 bg-primary-deep px-4 py-3 text-left">
                    Alumnado
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Media
                  </th>
                  {visibleUnits.map((u) => (
                    <th key={u.id} scope="colgroup" colSpan={(toolsByUnit.get(u.id)?.length ?? 0) + 1} className="px-3 py-3 text-left normal-case">
                      U{u.order} · {u.name}
                    </th>
                  ))}
                </tr>
                <tr className="border-b border-line bg-sidebar align-top text-label font-semibold text-ink">
                  <th scope="col" className="sticky left-0 z-10 bg-sidebar px-4 py-3 text-left font-normal text-muted">
                    Nombre y apellidos
                  </th>
                  <th scope="col" className="px-3 py-2">
                    <FilterSelect label="Media" value={filters.final ?? 'all'} onChange={(f) => setFilters((x) => ({ ...x, final: f }))} />
                  </th>
                  {visibleUnits.map((u) => (
                    <Fragment key={u.id}>
                      {(toolsByUnit.get(u.id) ?? []).map((t) => (
                        <th key={t.id} scope="col" className="px-3 py-3 text-center">
                          {t.name}
                          <span className="block text-caption font-normal text-muted">
                            {t.classification !== 'MANDATORY' && `${classificationLabels[t.classification]} · `}máx. {t.maxPoints}
                          </span>
                        </th>
                      ))}
                      <th scope="col" className="bg-chip/60 px-3 py-2">
                        <FilterSelect label={`Nota U${u.order}`} value={filters[u.id] ?? 'all'} onChange={(f) => setFilters((x) => ({ ...x, [u.id]: f }))} />
                      </th>
                    </Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={99} className="px-4 py-8 text-center text-muted">
                      Ningún estudiante coincide con los filtros.
                    </td>
                  </tr>
                )}
                {rows.map(({ student, final, units }, rowIndex) => {
                  const note = rowNote(student.id)
                  return (
                    <tr key={student.id} className="border-b border-line last:border-b-0 hover:bg-primary-soft/30">
                      <th scope="row" className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-normal">
                        <span className="block font-semibold whitespace-nowrap text-ink">{studentFullName(student)}</span>
                        <span className="text-caption text-muted">
                          {student.code}
                          {note && ` · ${note}`}
                        </span>
                      </th>
                      <td className="bg-chip/60 px-3 py-3 text-center">
                        <GradeCell result={final} emphasis />
                      </td>
                      {visibleUnits.map((u) => (
                        <Fragment key={u.id}>
                          {(toolsByUnit.get(u.id) ?? []).map((t) => (
                            <ScoreInput
                              key={t.id}
                              tool={t}
                              unit={u}
                              studentName={studentFullName(student)}
                              value={drafts[gradeKey(student.id, t.id)] ?? (calc.grades[gradeKey(student.id, t.id)] == null ? '' : String(calc.grades[gradeKey(student.id, t.id)]))}
                              validation={validation[gradeKey(student.id, t.id)]}
                              row={rowIndex}
                              col={columnIndex.get(t.id) ?? 0}
                              onChange={(raw) => setCell(gradeKey(student.id, t.id), raw)}
                              onKeyDown={(e, row, col) => onCellKeyDown(e, gradeKey(student.id, t.id), row, col)}
                            />
                          ))}
                          <td className="bg-chip/60 px-3 py-3 text-center">
                            <GradeCell result={units.get(u.id) ?? { status: 'na' }} />
                          </td>
                        </Fragment>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-line px-4 py-2.5 text-caption">
            <span className="text-muted">Tab ⇆ siguiente celda · Intro ↵ bajar y confirmar · Esc cancelar el cambio</span>
            {firstInvalidMessage && <span className="text-error">{firstInvalidMessage}</span>}
          </div>
        </div>
      )}

      {scopedUnits.length > 0 && (
        <Banner tone="info" title="Cálculo y precisión de las notas">
          <p>
            {scopedUnits.map((u) => `U${u.order}: puntos / ${unitTotalPoints(u.id, calc.tools)} × 10`).join(' · ')}. La media
            sigue los criterios evaluados.
          </p>
          <p>Se conservan los decimales en todos los cálculos; los filtros usan el valor sin redondear.</p>
          <p>Sólo la nota final exportable se redondea al entero más cercano (0,5 hacia arriba).</p>
        </Banner>
      )}

      {blockerDialog}
    </>
  )
}

function ScoreInput({
  tool,
  unit,
  studentName,
  value,
  validation,
  row,
  col,
  onChange,
  onKeyDown,
}: {
  tool: AssessmentTool
  unit: Unit
  studentName: string
  value: string
  validation: ReturnType<typeof validatePoints> | undefined
  row: number
  col: number
  onChange: (raw: string) => void
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>, row: number, col: number) => void
}) {
  const invalid = validation && !validation.valid
  const pending = !invalid && value.trim() === '' && tool.classification === 'MANDATORY'
  const state = invalid
    ? 'border-2 border-error bg-error-soft font-semibold text-error'
    : pending
      ? 'border border-warning bg-warning-soft text-warning placeholder:text-warning'
      : 'border border-line bg-surface text-ink'
  return (
    <td className="px-3 py-3 text-center align-top">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        data-row={row}
        data-col={col}
        value={value}
        placeholder={pending ? '—' : ''}
        aria-label={`${studentName} · ${tool.name} U${unit.order} (máx. ${tool.maxPoints})`}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => onKeyDown(e, row, col)}
        onFocus={(e) => e.target.select()}
        className={`h-9 w-20 rounded-sm text-center text-body-lg focus:outline-2 focus:outline-primary ${state}`}
      />
      {invalid && <span className="mt-1 block text-caption whitespace-nowrap text-error">{validation.message}</span>}
    </td>
  )
}
