/**
 * Frontend data model (DAS §3, ENT-001…ENT-010 / ENUM-001…ENUM-004).
 *
 * Simplification for the mock store: course, group and subject are flattened into
 * `Assignment` (a subject taught to one group in one academic year), and units/criteria
 * hang from the assignment so that edits only affect that group and year (UC-008/009).
 */
export type Id = string

export type Stage = 'PRIMARIA' | 'ESO' | 'BACHILLERATO'
export type Classification = 'MANDATORY' | 'EXTRA' | 'DUMMY'
export type AssessmentType = 'EXAM' | 'PROJECT' | 'ASSIGNMENT' | 'PRESENTATION'
export type EvaluationPeriod = 'FIRST_TERM' | 'SECOND_TERM' | 'THIRD_TERM'

export interface Teacher {
  id: Id
  name: string
  surname: string
  email: string
  /** Mock only: plain text in localStorage. The real backend stores a hash. */
  password: string
  profilePicture: string | null
}

export interface Student {
  id: Id
  /** Visible identifier, e.g. "A001" (ENT-003 id). Editable in MOCK-013. */
  code: string
  name: string
  surname: string
}

export interface Assignment {
  id: Id
  teacherId: Id
  academicYear: number
  subjectName: string
  stage: Stage
  level: number
  /** Group letter / label, e.g. "A". */
  groupName: string
  studentIds: Id[]
}

export interface Unit {
  id: Id
  assignmentId: Id
  name: string
  evaluationPeriod: EvaluationPeriod
  isDraft: boolean
  order: number
  criterionIds: Id[]
}

export interface Criterion {
  id: Id
  assignmentId: Id
  code: string
  description: string
}

export interface AssessmentTool {
  id: Id
  unitId: Id
  name: string
  type: AssessmentType
  classification: Classification
  maxPoints: number
}

/** Key: `${studentId}:${toolId}`. Missing key or `null` = pending (never 0). */
export type GradeMap = Record<string, number | null>

export interface GradeBookData {
  version: 1
  teachers: Teacher[]
  students: Student[]
  assignments: Assignment[]
  units: Unit[]
  criteria: Criterion[]
  tools: AssessmentTool[]
  grades: GradeMap
}

export function gradeKey(studentId: Id, toolId: Id): string {
  return `${studentId}:${toolId}`
}
