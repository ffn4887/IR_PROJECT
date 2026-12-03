import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { AssignmentData } from '../../context/GradeBookContext'
import type { Student } from '../../data/types'
import { gradeKey } from '../../data/types'
import { SelectInput } from '../../components/ui/Field'
import { studentBreakdown, unitsInScope, type CalcInput, type Scope, type StudentBreakdown } from '../../utils/gradeCalculator'
import { scopeLabels, scopes } from '../../utils/format'

export interface StudentResult {
  student: Student
  breakdown: StudentBreakdown
  /** Mandatory scores recorded / expected in the scope. */
  recorded: number
  expected: number
}

/** Mandatory score cells (student × MANDATORY tool of a gradable unit in scope). */
function countScores(studentId: string, calc: CalcInput, scope: Scope) {
  let recorded = 0
  let expected = 0
  for (const unit of unitsInScope(calc.units, calc.tools, scope)) {
    for (const t of calc.tools) {
      if (t.unitId !== unit.id || t.classification !== 'MANDATORY') continue
      expected++
      if (calc.grades[gradeKey(studentId, t.id)] != null) recorded++
    }
  }
  return { recorded, expected }
}

export function computeGroupResults(students: Student[], calc: CalcInput, scope: Scope): StudentResult[] {
  return students.map((student) => ({
    student,
    breakdown: studentBreakdown(student.id, calc, scope),
    ...countScores(student.id, calc, scope),
  }))
}

export function useGroupResults(data: AssignmentData, scope: Scope): StudentResult[] {
  return useMemo(() => computeGroupResults(data.students, data.calc, scope), [data.students, data.calc, scope])
}

/** Evaluation period stored in `?period=` so it survives navigation between screens. */
export function useScope(): [Scope, (scope: Scope) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get('period')
  const scope = (scopes as string[]).includes(raw ?? '') ? (raw as Scope) : 'FIRST_TERM'
  const setScope = (next: Scope) =>
    setParams(
      (p) => {
        p.set('period', next)
        return p
      },
      { replace: true },
    )
  return [scope, setScope]
}

export function ScopeSelect({ value, onChange, className = 'w-48' }: { value: Scope; onChange: (s: Scope) => void; className?: string }) {
  return (
    <SelectInput aria-label="Evaluación" value={value} onChange={(e) => onChange(e.target.value as Scope)} className={className}>
      {scopes.map((s) => (
        <option key={s} value={s}>
          {scopeLabels[s]}
        </option>
      ))}
    </SelectInput>
  )
}

const preciseFormatter = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "7,25" / "7,0417…": at least 2 decimals; flags values that have more than 4. */
export function formatPrecise(value: number): string {
  const text = preciseFormatter.format(value)
  const decimals = value.toString().split('.')[1]?.length ?? 0
  return decimals > 4 ? `${text}` : text
}
