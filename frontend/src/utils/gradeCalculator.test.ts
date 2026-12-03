import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/mockData'
import type { AssessmentTool, Unit } from '../data/types'
import { Fraction, studentBreakdown, unitGrade, unlinkedCriteria, validatePoints, type CalcInput } from './gradeCalculator'

const db = createSeedData()
const mathA: CalcInput = {
  units: db.units.filter((u) => u.assignmentId === 'mat-2eso-a'),
  criteria: db.criteria.filter((c) => c.assignmentId === 'mat-2eso-a'),
  tools: db.tools,
  grades: db.grades,
}
const byCode = (code: string) => db.students.find((s) => s.code === code)!.id

describe('MOCK-022 reference values (Matemáticas 2.º ESO A, 1.ª evaluación)', () => {
  it.each([
    ['A001', 6.5, 8.0, 7.25],
    ['A002', 8.2, 8.5, 8.35],
    ['A003', 9.0, 9.0, 9.0],
    ['A004', 4.5, 5.0, 4.75],
    ['A005', 7.3, 7.0, 7.15],
    ['A006', 5.5, 6.0, 5.75],
  ])('%s → U1 %d, U2 %d, media %d', (code, u1, u2, avg) => {
    const b = studentBreakdown(byCode(code), mathA, 'FIRST_TERM')
    expect(b.units.map((u) => (u.result.status === 'ok' ? u.result.value.toNumber() : null))).toEqual([u1, u2])
    expect(b.final.status === 'ok' && b.final.value.toNumber()).toBeCloseTo(avg, 10)
  })

  it('Sofía (U1 project pending) and Pablo (U2 project pending) have no final grade', () => {
    const sofia = studentBreakdown(byCode('A007'), mathA, 'FIRST_TERM')
    expect(sofia.units[0].result).toEqual({ status: 'pending', missing: ['Proyecto'] })
    expect(sofia.units[1].result.status === 'ok' && sofia.units[1].result.value.toNumber()).toBe(7.5)
    expect(sofia.final.status).toBe('pending')
    expect(sofia.exportable).toBeNull()
    expect(studentBreakdown(byCode('A008'), mathA, 'FIRST_TERM').final.status).toBe('pending')
  })

  it('criterion 3.1 is unlinked and not counted in the average (CON-001 warning)', () => {
    expect(unlinkedCriteria(mathA.criteria, mathA.units).map((c) => c.code)).toEqual(['3.1'])
    const b = studentBreakdown(byCode('A001'), mathA, 'FIRST_TERM')
    expect(b.criteria.map((c) => c.criterion.code)).toEqual(['1.1', '1.2', '2.1'])
  })

  it('draft U3 is ignored', () => {
    expect(studentBreakdown(byCode('A001'), mathA, 'SECOND_TERM').final.status).toBe('na')
  })
})

describe('rounding (only on export, 0.5 upwards, exact)', () => {
  it.each([
    [new Fraction(725n, 100n), 7],
    [new Fraction(45n, 10n), 5],
    [new Fraction(449999n, 100000n), 4],
    [new Fraction(95n, 10n), 10],
    [new Fraction(0n), 0],
  ])('%o → %d', (f, expected) => expect(f.roundHalfUp()).toBe(expected))

  it('keeps every decimal: (6.5 + 7.25 + 8) / 3 is exactly 7.25', () => {
    const b = studentBreakdown(byCode('A001'), mathA, 'FIRST_TERM')
    expect(b.final.status === 'ok' && [b.final.value.num, b.final.value.den]).toEqual([29n, 4n])
    expect(b.exportable).toBe(7)
  })

  it('a third-based average rounds correctly (exact 6.5 via 13/2)', () => {
    expect(new Fraction(39n, 6n).roundHalfUp()).toBe(7)
  })
})

describe('classifications', () => {
  const unit: Unit = { id: 'u', assignmentId: 'x', name: 'U', evaluationPeriod: 'FIRST_TERM', isDraft: false, order: 1, criterionIds: [] }
  const tools: AssessmentTool[] = [
    { id: 'm', unitId: 'u', name: 'Examen', type: 'EXAM', classification: 'MANDATORY', maxPoints: 10 },
    { id: 'e', unitId: 'u', name: 'Extra', type: 'ASSIGNMENT', classification: 'EXTRA', maxPoints: 5 },
    { id: 'd', unitId: 'u', name: 'Dummy', type: 'ASSIGNMENT', classification: 'DUMMY', maxPoints: 50 },
  ]
  const grade = (g: Record<string, number | null>) => {
    const r = unitGrade('s', unit, tools, Object.fromEntries(Object.entries(g).map(([k, v]) => [`s:${k}`, v])))
    return r.status === 'ok' ? r.value.toNumber() : r.status
  }

  it('EXTRA adds points without growing the denominator, capped at 10', () => {
    expect(grade({ m: 6, e: 2, d: 50 })).toBe(8)
    expect(grade({ m: 9, e: 5 })).toBe(10)
  })
  it('missing EXTRA is not pending; DUMMY never counts', () => {
    expect(grade({ m: 7 })).toBe(7)
    expect(grade({ m: 7, d: null })).toBe(7)
  })
  it('missing MANDATORY is pending, never 0', () => {
    expect(grade({ m: null, e: 5 })).toBe('pending')
  })
})

describe('validatePoints (CON-002)', () => {
  it('accepts integers in range and empty as pending', () => {
    expect(validatePoints('15', 15)).toEqual({ valid: true, value: 15 })
    expect(validatePoints('0', 15)).toEqual({ valid: true, value: 0 })
    expect(validatePoints(' ', 15)).toEqual({ valid: true, value: null })
  })
  it('rejects out of range, negatives and decimals', () => {
    expect(validatePoints('18', 15)).toEqual({ valid: false, message: 'Entre 0 y 15' })
    expect(validatePoints('-1', 15).valid).toBe(false)
    expect(validatePoints('7,5', 15).valid).toBe(false)
  })
})
