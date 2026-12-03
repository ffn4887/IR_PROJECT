/**
 * Grade calculation engine (BRU-001…BRU-003, UC-031, NFRQ-004).
 *
 *   unit      = (Σ points of MANDATORY + Σ points of EXTRA) / Σ maxPoints of MANDATORY × 10   (cap 10)
 *   criterion = arithmetic mean of the grades of its linked units
 *   final     = arithmetic mean of the evaluated criteria
 *   exported  = final rounded to the nearest integer, 0.5 upwards — ONLY on export
 *
 * All values are exact fractions (BigInt), so there is no intermediate rounding and
 * x.5 always rounds up. `null` points are pending and propagate upwards; they are never 0.
 */
import type { AssessmentTool, Criterion, EvaluationPeriod, GradeMap, Id, Unit } from '../data/types'
import { gradeKey } from '../data/types'

// ---------------------------------------------------------------------------
// Exact fractions
// ---------------------------------------------------------------------------

export class Fraction {
  readonly num: bigint
  readonly den: bigint

  constructor(num: bigint, den: bigint = 1n) {
    if (den === 0n) throw new RangeError('Denominator cannot be zero')
    if (den < 0n) {
      num = -num
      den = -den
    }
    const g = gcd(num < 0n ? -num : num, den)
    this.num = num / g
    this.den = den / g
  }

  static of(n: number): Fraction {
    return new Fraction(BigInt(n))
  }

  add(o: Fraction): Fraction {
    return new Fraction(this.num * o.den + o.num * this.den, this.den * o.den)
  }

  mul(o: Fraction): Fraction {
    return new Fraction(this.num * o.num, this.den * o.den)
  }

  div(o: Fraction): Fraction {
    return new Fraction(this.num * o.den, this.den * o.num)
  }

  compare(o: Fraction): number {
    const d = this.num * o.den - o.num * this.den
    return d === 0n ? 0 : d > 0n ? 1 : -1
  }

  min(o: Fraction): Fraction {
    return this.compare(o) <= 0 ? this : o
  }

  /** Nearest integer, halves rounded up (grades are never negative). */
  roundHalfUp(): number {
    return Number((2n * this.num + this.den) / (2n * this.den))
  }

  toNumber(): number {
    return Number(this.num) / Number(this.den)
  }
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b]
  return a === 0n ? 1n : a
}

function mean(values: Fraction[]): Fraction {
  return values.reduce((acc, v) => acc.add(v), new Fraction(0n)).div(Fraction.of(values.length))
}

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export type GradeResult =
  | { status: 'ok'; value: Fraction }
  /** Some score is missing; `missing` lists what (e.g. tool names or unit names). */
  | { status: 'pending'; missing: string[] }
  /** Nothing to evaluate (no mandatory tools, no linked units, no evaluated criteria…). */
  | { status: 'na' }

export const isOk = (r: GradeResult): r is { status: 'ok'; value: Fraction } => r.status === 'ok'

/** Evaluation scope: one period, or the whole course. */
export type Scope = EvaluationPeriod | 'FINAL'

export interface CalcInput {
  units: Unit[]
  criteria: Criterion[]
  tools: AssessmentTool[]
  grades: GradeMap
}

// ---------------------------------------------------------------------------
// Validation (CON-002 / BRU-005)
// ---------------------------------------------------------------------------

export type PointsValidation = { valid: true; value: number | null } | { valid: false; message: string }

/** Parses a raw cell value. Empty → pending (`null`). Integers within [0, maxPoints] only. */
export function validatePoints(raw: string, maxPoints: number): PointsValidation {
  const text = raw.trim()
  if (text === '') return { valid: true, value: null }
  if (!/^-?\d+$/.test(text)) return { valid: false, message: `Entero entre 0 y ${maxPoints}` }
  const value = Number(text)
  if (value < 0 || value > maxPoints) return { valid: false, message: `Entre 0 y ${maxPoints}` }
  return { valid: true, value }
}

// ---------------------------------------------------------------------------
// Unit grade (BRU-001)
// ---------------------------------------------------------------------------

export function toolsOfUnit(unitId: Id, tools: AssessmentTool[]): AssessmentTool[] {
  return tools.filter((t) => t.unitId === unitId)
}

/** Σ maxPoints of the MANDATORY tools — the denominator of the unit grade. */
export function unitTotalPoints(unitId: Id, tools: AssessmentTool[]): number {
  return toolsOfUnit(unitId, tools)
    .filter((t) => t.classification === 'MANDATORY')
    .reduce((sum, t) => sum + t.maxPoints, 0)
}

/** A unit takes part in the calculation if it is not a draft and has mandatory tools. */
export function isGradableUnit(unit: Unit, tools: AssessmentTool[]): boolean {
  return !unit.isDraft && unitTotalPoints(unit.id, tools) > 0
}

export function unitGrade(studentId: Id, unit: Unit, tools: AssessmentTool[], grades: GradeMap): GradeResult {
  if (unit.isDraft) return { status: 'na' }
  const unitTools = toolsOfUnit(unit.id, tools)
  const mandatory = unitTools.filter((t) => t.classification === 'MANDATORY')
  const denominator = mandatory.reduce((sum, t) => sum + t.maxPoints, 0)
  if (denominator === 0) return { status: 'na' }

  const missing = mandatory.filter((t) => grades[gradeKey(studentId, t.id)] == null).map((t) => t.name)
  if (missing.length > 0) return { status: 'pending', missing }

  let obtained = 0
  for (const t of unitTools) {
    if (t.classification === 'DUMMY') continue
    // EXTRA tools are optional: a missing EXTRA score simply adds nothing.
    obtained += grades[gradeKey(studentId, t.id)] ?? 0
  }
  const ten = Fraction.of(10)
  const value = Fraction.of(obtained).div(Fraction.of(denominator)).mul(ten).min(ten)
  return { status: 'ok', value }
}

// ---------------------------------------------------------------------------
// Criterion grade (BRU-002) and final grade (BRU-003)
// ---------------------------------------------------------------------------

export function unitsInScope(units: Unit[], tools: AssessmentTool[], scope: Scope): Unit[] {
  return units
    .filter((u) => isGradableUnit(u, tools))
    .filter((u) => scope === 'FINAL' || u.evaluationPeriod === scope)
    .sort((a, b) => a.order - b.order)
}

export function linkedUnits(criterion: Criterion, units: Unit[]): Unit[] {
  return units.filter((u) => u.criterionIds.includes(criterion.id))
}

export function criterionGrade(
  studentId: Id,
  criterion: Criterion,
  input: CalcInput,
  scope: Scope,
): { result: GradeResult; units: { unit: Unit; result: GradeResult }[] } {
  const scoped = linkedUnits(criterion, unitsInScope(input.units, input.tools, scope))
  const units = scoped.map((unit) => ({ unit, result: unitGrade(studentId, unit, input.tools, input.grades) }))
  if (units.length === 0) return { result: { status: 'na' }, units }

  const pending = units.filter((u) => u.result.status === 'pending')
  if (pending.length > 0) {
    return { result: { status: 'pending', missing: pending.map((u) => u.unit.name) }, units }
  }
  return { result: { status: 'ok', value: mean(units.map((u) => (u.result as { value: Fraction }).value)) }, units }
}

export interface CriterionBreakdown {
  criterion: Criterion
  result: GradeResult
  units: { unit: Unit; result: GradeResult }[]
}

export interface StudentBreakdown {
  /** Grades of every gradable unit in scope. */
  units: { unit: Unit; result: GradeResult; obtained: number | null; total: number }[]
  /** Criteria evaluated in the scope (linked to ≥1 gradable unit of the scope). */
  criteria: CriterionBreakdown[]
  /** Unrounded average of the evaluated criteria. */
  final: GradeResult
  /** Integer grade for Séneca, or null when the final grade is not available. */
  exportable: number | null
}

export function studentBreakdown(studentId: Id, input: CalcInput, scope: Scope): StudentBreakdown {
  const scopedUnits = unitsInScope(input.units, input.tools, scope)

  const units = scopedUnits.map((unit) => {
    const result = unitGrade(studentId, unit, input.tools, input.grades)
    const unitTools = toolsOfUnit(unit.id, input.tools).filter((t) => t.classification !== 'DUMMY')
    const obtained =
      result.status === 'ok'
        ? unitTools.reduce((sum, t) => sum + (input.grades[gradeKey(studentId, t.id)] ?? 0), 0)
        : null
    return { unit, result, obtained, total: unitTotalPoints(unit.id, input.tools) }
  })

  const criteria = input.criteria
    .map((criterion) => ({ criterion, ...criterionGrade(studentId, criterion, input, scope) }))
    .filter((c) => c.result.status !== 'na')
    .sort((a, b) => compareCodes(a.criterion.code, b.criterion.code))

  let final: GradeResult
  if (criteria.length === 0) final = { status: 'na' }
  else {
    const pending = criteria.filter((c) => c.result.status === 'pending')
    final =
      pending.length > 0
        ? { status: 'pending', missing: [...new Set(pending.flatMap((c) => (c.result as { missing: string[] }).missing))] }
        : { status: 'ok', value: mean(criteria.map((c) => (c.result as { value: Fraction }).value)) }
  }

  return { units, criteria, final, exportable: isOk(final) ? final.value.roundHalfUp() : null }
}

/** CON-001 / BRU-004: criteria not linked to any unit (shown as a warning). */
export function unlinkedCriteria(criteria: Criterion[], units: Unit[]): Criterion[] {
  return criteria.filter((c) => !units.some((u) => u.criterionIds.includes(c.id)))
}

/** Natural order for criterion codes: "1.2" < "1.10" < "2.1". */
export function compareCodes(a: string, b: string): number {
  return a.localeCompare(b, 'es', { numeric: true })
}
