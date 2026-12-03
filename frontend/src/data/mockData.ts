import type {
  AssessmentTool,
  AssessmentType,
  Assignment,
  Criterion,
  GradeBookData,
  GradeMap,
  Student,
  Unit,
} from './types'
import { gradeKey } from './types'

/** Corporate e-mail domain accepted on sign-up / profile edit (UC-002, UC-005). */
export const CORPORATE_DOMAIN = 'colegio.edu'

export const DEMO_EMAIL = 'elena.romero@colegio.edu'
export const DEMO_PASSWORD = 'Salesianos#2026'

const TEACHER_ID = 't-elena'

// ---------------------------------------------------------------------------
// Matemáticas · 2.º ESO A · 2026/2027 — exact data of MOCK-014, MOCK-019 and MOCK-022
// ---------------------------------------------------------------------------

const mathAStudents: Student[] = [
  ['A001', 'Ana', 'García Martín'],
  ['A002', 'Daniel', 'Romero Vega'],
  ['A003', 'Lucía', 'Torres Gil'],
  ['A004', 'Hugo', 'Medina Ruiz'],
  ['A005', 'Carmen', 'López Rey'],
  ['A006', 'Mateo', 'Santos León'],
  ['A007', 'Sofía', 'Ruiz Cano'],
  ['A008', 'Pablo', 'Navarro Díaz'],
].map(([code, name, surname]) => ({ id: `s-${code.toLowerCase()}`, code, name, surname }))

const MATH_A = 'mat-2eso-a'

const mathACriteria: Criterion[] = [
  { id: 'c-a-1-1', assignmentId: MATH_A, code: '1.1', description: 'Interpretar y organizar los datos de un problema.' },
  { id: 'c-a-1-2', assignmentId: MATH_A, code: '1.2', description: 'Elegir estrategias y explicar el proceso de resolución.' },
  { id: 'c-a-2-1', assignmentId: MATH_A, code: '2.1', description: 'Comprobar la validez de una solución y argumentarla.' },
  { id: 'c-a-3-1', assignmentId: MATH_A, code: '3.1', description: 'Reconocer relaciones geométricas en el entorno.' },
]

const mathAUnits: Unit[] = [
  {
    id: 'u-a-1',
    assignmentId: MATH_A,
    name: 'Números y proporcionalidad',
    evaluationPeriod: 'FIRST_TERM',
    isDraft: false,
    order: 1,
    criterionIds: ['c-a-1-1', 'c-a-1-2'],
  },
  {
    id: 'u-a-2',
    assignmentId: MATH_A,
    name: 'Álgebra y resolución de problemas',
    evaluationPeriod: 'FIRST_TERM',
    isDraft: false,
    order: 2,
    criterionIds: ['c-a-1-2', 'c-a-2-1'],
  },
  {
    id: 'u-a-3',
    assignmentId: MATH_A,
    name: 'Geometría en el entorno',
    evaluationPeriod: 'SECOND_TERM',
    isDraft: true,
    order: 3,
    criterionIds: [],
  },
]

function tool(id: string, unitId: string, name: string, type: AssessmentType, maxPoints: number): AssessmentTool {
  return { id, unitId, name, type, classification: 'MANDATORY', maxPoints }
}

const mathATools: AssessmentTool[] = [
  tool('i-a-1-exam', 'u-a-1', 'Examen', 'EXAM', 70),
  tool('i-a-1-proj', 'u-a-1', 'Proyecto', 'PROJECT', 15),
  tool('i-a-1-task', 'u-a-1', 'Tareas', 'ASSIGNMENT', 15),
  tool('i-a-2-exam', 'u-a-2', 'Examen', 'EXAM', 40),
  tool('i-a-2-proj', 'u-a-2', 'Proyecto', 'PROJECT', 20),
]

/** MOCK-022 rows: [U1 Examen, U1 Proyecto, U1 Tareas, U2 Examen, U2 Proyecto]. */
const mathAScores: Record<string, (number | null)[]> = {
  A001: [42, 12, 11, 32, 16],
  A002: [56, 13, 13, 34, 17],
  A003: [63, 14, 13, 36, 18],
  A004: [28, 9, 8, 20, 10],
  A005: [49, 12, 12, 28, 14],
  A006: [35, 10, 10, 24, 12],
  // In the mockup Sofía has an unsaved invalid "18" (max 15): the stored value is pending.
  A007: [49, null, 10, 30, 15],
  // Pablo is missing the U2 project ("Falta proyecto").
  A008: [42, 12, 11, 28, null],
}

// ---------------------------------------------------------------------------
// Generated groups (2.º ESO B, 3.º ESO B, 2025/2026 history)
// ---------------------------------------------------------------------------

const FIRST_NAMES = [
  'Alejandro', 'Lucía', 'Martín', 'Paula', 'Hugo', 'Daniela', 'Álvaro', 'María', 'Adrián', 'Sara',
  'Diego', 'Carla', 'Javier', 'Irene', 'Manuel', 'Elena', 'Pablo', 'Marta', 'Sergio', 'Alba',
  'Rubén', 'Nerea', 'Iván', 'Claudia', 'Raúl', 'Noelia', 'Marcos', 'Inés', 'Jorge', 'Rocío',
]
const SURNAMES = [
  'García', 'Fernández', 'González', 'Rodríguez', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín',
  'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Alonso', 'Gutiérrez',
  'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Ramírez', 'Serrano', 'Blanco', 'Molina',
]

/** Small deterministic PRNG so the demo data is identical on every reset. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generateStudents(prefix: string, count: number, seed: number): Student[] {
  const rand = mulberry32(seed)
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]
  return Array.from({ length: count }, (_, i) => {
    const code = `${prefix}${String(i + 1).padStart(3, '0')}`
    return {
      id: `s-${code.toLowerCase()}`,
      code,
      name: pick(FIRST_NAMES),
      surname: `${pick(SURNAMES)} ${pick(SURNAMES)}`,
    }
  })
}

/** Copies a method (criteria, units, tools) into another assignment, like UC-010. */
function cloneMethod(fromId: string, toId: string, criteria: Criterion[], units: Unit[], tools: AssessmentTool[]) {
  const critMap = new Map(criteria.map((c) => [c.id, c.id.replace(fromId, toId)]))
  const unitMap = new Map(units.map((u) => [u.id, u.id.replace(fromId, toId)]))
  return {
    criteria: criteria.map((c) => ({ ...c, id: critMap.get(c.id)!, assignmentId: toId })),
    units: units.map((u) => ({
      ...u,
      id: unitMap.get(u.id)!,
      assignmentId: toId,
      criterionIds: u.criterionIds.map((id) => critMap.get(id)!),
    })),
    tools: tools.map((t) => ({ ...t, id: t.id.replace(fromId, toId), unitId: unitMap.get(t.unitId)! })),
  }
}

/** Plausible integer scores; ~4% of cells left pending. */
function generateScores(students: Student[], tools: AssessmentTool[], seed: number): GradeMap {
  const rand = mulberry32(seed)
  const grades: GradeMap = {}
  for (const s of students) {
    const ability = 0.35 + rand() * 0.6
    for (const t of tools) {
      if (rand() < 0.04) {
        grades[gradeKey(s.id, t.id)] = null
        continue
      }
      const ratio = Math.min(1, Math.max(0, ability + (rand() - 0.5) * 0.3))
      grades[gradeKey(s.id, t.id)] = Math.round(ratio * t.maxPoints)
    }
  }
  return grades
}

export function createSeedData(): GradeBookData {
  // Matemáticas 2.º ESO A uses fixed ids prefixed with "a"; derived methods use the assignment id.
  const baseCriteria = mathACriteria.map((c) => ({ ...c, id: c.id.replace('c-a-', `c-${MATH_A}-`) }))
  const baseUnits = mathAUnits.map((u) => ({
    ...u,
    id: u.id.replace('u-a-', `u-${MATH_A}-`),
    criterionIds: u.criterionIds.map((id) => id.replace('c-a-', `c-${MATH_A}-`)),
  }))
  const baseTools = mathATools.map((t) => ({
    ...t,
    id: t.id.replace('i-a-', `i-${MATH_A}-`),
    unitId: t.unitId.replace('u-a-', `u-${MATH_A}-`),
  }))

  const mathAGrades: GradeMap = {}
  for (const s of mathAStudents) {
    mathAScores[s.code].forEach((points, i) => {
      mathAGrades[gradeKey(s.id, baseTools[i].id)] = points
    })
  }

  // Matemáticas 2.º ESO B — same method, 24 students, generated scores.
  const MATH_B = 'mat-2eso-b'
  const mathBStudents = generateStudents('B', 24, 2026)
  const mathB = cloneMethod(MATH_A, MATH_B, baseCriteria, baseUnits, baseTools)
  const mathBGrades = generateScores(mathBStudents, mathB.tools, 7)

  // Tecnología 3.º ESO B — 22 students.
  const TECH = 'tec-3eso-b'
  const techStudents = generateStudents('T', 22, 3303)
  const techCriteria: Criterion[] = [
    { id: `c-${TECH}-1-1`, assignmentId: TECH, code: '1.1', description: 'Buscar y seleccionar información técnica de forma crítica.' },
    { id: `c-${TECH}-2-1`, assignmentId: TECH, code: '2.1', description: 'Idear y diseñar soluciones a problemas tecnológicos.' },
    { id: `c-${TECH}-3-1`, assignmentId: TECH, code: '3.1', description: 'Fabricar objetos o modelos aplicando técnicas seguras.' },
  ]
  const techUnits: Unit[] = [
    { id: `u-${TECH}-1`, assignmentId: TECH, name: 'Proceso de resolución de problemas', evaluationPeriod: 'FIRST_TERM', isDraft: false, order: 1, criterionIds: [`c-${TECH}-1-1`, `c-${TECH}-2-1`] },
    { id: `u-${TECH}-2`, assignmentId: TECH, name: 'Estructuras y mecanismos', evaluationPeriod: 'FIRST_TERM', isDraft: false, order: 2, criterionIds: [`c-${TECH}-2-1`, `c-${TECH}-3-1`] },
  ]
  const techTools: AssessmentTool[] = [
    { id: `i-${TECH}-1-exam`, unitId: `u-${TECH}-1`, name: 'Examen', type: 'EXAM', classification: 'MANDATORY', maxPoints: 50 },
    { id: `i-${TECH}-1-pres`, unitId: `u-${TECH}-1`, name: 'Presentación', type: 'PRESENTATION', classification: 'MANDATORY', maxPoints: 20 },
    { id: `i-${TECH}-2-proj`, unitId: `u-${TECH}-2`, name: 'Proyecto de taller', type: 'PROJECT', classification: 'MANDATORY', maxPoints: 60 },
    { id: `i-${TECH}-2-extra`, unitId: `u-${TECH}-2`, name: 'Reto opcional', type: 'ASSIGNMENT', classification: 'EXTRA', maxPoints: 5 },
  ]
  const techGrades = generateScores(techStudents, techTools, 11)

  // History: Matemáticas 2.º ESO A in 2025/2026, available for "Copiar método" (UC-010).
  const MATH_PREV = 'mat-2eso-a-2025'
  const prevStudents = generateStudents('P', 6, 2025)
  const prev = cloneMethod(MATH_A, MATH_PREV, baseCriteria, baseUnits, baseTools)
  const prevGrades = generateScores(prevStudents, prev.tools, 25)

  const assignments: Assignment[] = [
    { id: MATH_A, teacherId: TEACHER_ID, academicYear: 2026, subjectName: 'Matemáticas', stage: 'ESO', level: 2, groupName: 'A', studentIds: mathAStudents.map((s) => s.id) },
    { id: MATH_B, teacherId: TEACHER_ID, academicYear: 2026, subjectName: 'Matemáticas', stage: 'ESO', level: 2, groupName: 'B', studentIds: mathBStudents.map((s) => s.id) },
    { id: TECH, teacherId: TEACHER_ID, academicYear: 2026, subjectName: 'Tecnología', stage: 'ESO', level: 3, groupName: 'B', studentIds: techStudents.map((s) => s.id) },
    { id: MATH_PREV, teacherId: TEACHER_ID, academicYear: 2025, subjectName: 'Matemáticas', stage: 'ESO', level: 2, groupName: 'A', studentIds: prevStudents.map((s) => s.id) },
  ]

  return {
    version: 1,
    teachers: [
      { id: TEACHER_ID, name: 'Elena', surname: 'Romero', email: DEMO_EMAIL, password: DEMO_PASSWORD, profilePicture: null },
    ],
    students: [...mathAStudents, ...mathBStudents, ...techStudents, ...prevStudents],
    assignments,
    units: [...baseUnits, ...mathB.units, ...techUnits, ...prev.units],
    criteria: [...baseCriteria, ...mathB.criteria, ...techCriteria, ...prev.criteria],
    tools: [...baseTools, ...mathB.tools, ...techTools, ...prev.tools],
    grades: { ...mathAGrades, ...mathBGrades, ...techGrades, ...prevGrades },
  }
}
