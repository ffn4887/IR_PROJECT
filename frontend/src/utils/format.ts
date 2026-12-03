import type { AssessmentType, Assignment, Classification, EvaluationPeriod, Stage, Student } from '../data/types'
import type { GradeResult, Scope } from './gradeCalculator'

const gradeFormatter = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Display only ("7,25"). The underlying value keeps every decimal. */
export function formatNumber(value: number): string {
  return gradeFormatter.format(value)
}

export function formatGrade(result: GradeResult): string {
  return result.status === 'ok' ? formatNumber(result.value.toNumber()) : '—'
}

export const stageLabels: Record<Stage, string> = {
  PRIMARIA: 'Primaria',
  ESO: 'ESO',
  BACHILLERATO: 'Bachillerato',
}

/** CON-005 / BRU-008 */
export const stageMaxLevel: Record<Stage, number> = { PRIMARIA: 6, ESO: 4, BACHILLERATO: 2 }

/** "2.º ESO" */
export function courseLabel(stage: Stage, level: number): string {
  return `${level}.º ${stageLabels[stage]}`
}

/** "2.º ESO A" */
export function groupLabel(a: Pick<Assignment, 'stage' | 'level' | 'groupName'>): string {
  return `${courseLabel(a.stage, a.level)} ${a.groupName}`
}

/** "Matemáticas · 2.º ESO A" */
export function assignmentLabel(a: Assignment): string {
  return `${a.subjectName} · ${groupLabel(a)}`
}

export function studentFullName(s: Pick<Student, 'name' | 'surname'>): string {
  return `${s.name} ${s.surname}`
}

export const periodLabels: Record<EvaluationPeriod, string> = {
  FIRST_TERM: '1.ª evaluación',
  SECOND_TERM: '2.ª evaluación',
  THIRD_TERM: '3.ª evaluación',
}

export const scopeLabels: Record<Scope, string> = { ...periodLabels, FINAL: 'Evaluación final' }

export const periods: EvaluationPeriod[] = ['FIRST_TERM', 'SECOND_TERM', 'THIRD_TERM']
export const scopes: Scope[] = [...periods, 'FINAL']

export const classificationLabels: Record<Classification, string> = {
  MANDATORY: 'Obligatorio',
  EXTRA: 'Extra',
  DUMMY: 'Dummy',
}

export const classificationHints: Record<Classification, string> = {
  MANDATORY: 'Cuenta en la nota de la unidad.',
  EXTRA: 'Opcional: suma puntos sin aumentar el total (máx. 10).',
  DUMMY: 'Para tu organización; no cuenta en la nota.',
}

export const typeLabels: Record<AssessmentType, string> = {
  EXAM: 'Examen',
  PROJECT: 'Proyecto',
  ASSIGNMENT: 'Tarea',
  PRESENTATION: 'Presentación',
}

export function pluralize(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}

/** Case/accent-insensitive comparison for searches and duplicate detection. */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}
