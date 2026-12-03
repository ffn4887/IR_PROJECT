import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createSeedData } from '../data/mockData'
import type {
  AssessmentTool,
  Assignment,
  Criterion,
  GradeBookData,
  GradeMap,
  Id,
  Student,
  Teacher,
  Unit,
} from '../data/types'
import { gradeKey } from '../data/types'
import { compareCodes, type CalcInput } from '../utils/gradeCalculator'
import { currentAcademicYear } from '../lib/academicYear'

const DATA_KEY = 'salesianos-gradebook:data'
const SESSION_KEY = 'salesianos-gradebook:session'

interface SessionState {
  teacherId: Id | null
  year: number
}

/** Transient (not persisted) CSV file waiting for review in MOCK-011 / MOCK-020. */
export interface PendingImport {
  assignmentId: Id
  fileName: string
  text: string
}

type Result = { ok: true; id?: Id } | { ok: false; error: string }

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`

function loadData(): GradeBookData {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as GradeBookData
      if (parsed.version === 1) return parsed
    }
  } catch {
    // Corrupted storage: fall back to the demo data.
  }
  return createSeedData()
}

function loadSession(): SessionState {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw) return JSON.parse(raw) as SessionState
  } catch {
    // ignore
  }
  return { teacherId: null, year: currentAcademicYear() }
}

/** Removes every score of the given tools. */
function withoutGrades(grades: GradeMap, toolIds: Set<Id>, studentIds?: Set<Id>): GradeMap {
  return Object.fromEntries(
    Object.entries(grades).filter(([key]) => {
      const [studentId, toolId] = key.split(':')
      return !(toolIds.has(toolId) && (!studentIds || studentIds.has(studentId)))
    }),
  )
}

function useGradeBookStore() {
  const [data, setData] = useState<GradeBookData>(loadData)
  const [session, setSession] = useState<SessionState>(loadSession)
  const [lastSavedAt, setLastSavedAt] = useState(() => new Date())
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [studentImport, setStudentImport] = useState<PendingImport | null>(null)
  const [criteriaImport, setCriteriaImport] = useState<PendingImport | null>(null)

  const firstRender = useRef(true)
  useEffect(() => {
    localStorage.setItem(DATA_KEY, JSON.stringify(data))
    if (firstRender.current) firstRender.current = false
    else setLastSavedAt(new Date())
  }, [data])
  useEffect(() => localStorage.setItem(SESSION_KEY, JSON.stringify(session)), [session])

  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), [])
  const dismissToast = useCallback(() => setToast(null), [])

  const update = useCallback((fn: (d: GradeBookData) => GradeBookData) => setData(fn), [])

  const teacher = data.teachers.find((t) => t.id === session.teacherId) ?? null

  // ---------------------------------------------------------------- session
  const login = useCallback(
    (email: string, password: string): Result => {
      const t = data.teachers.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!t || t.password !== password) return { ok: false, error: 'El correo o la contraseña no son correctos.' }
      setSession({ teacherId: t.id, year: currentAcademicYear() })
      return { ok: true }
    },
    [data.teachers],
  )

  const logout = useCallback(() => setSession((s) => ({ ...s, teacherId: null })), [])

  const register = useCallback(
    (input: Omit<Teacher, 'id' | 'profilePicture'>): Result => {
      if (data.teachers.some((t) => t.email.toLowerCase() === input.email.toLowerCase())) {
        return { ok: false, error: 'Ya existe una cuenta con este correo.' }
      }
      update((d) => ({ ...d, teachers: [...d.teachers, { ...input, id: newId('t'), profilePicture: null }] }))
      return { ok: true }
    },
    [data.teachers, update],
  )

  const resetPassword = useCallback(
    (email: string, password: string) =>
      update((d) => ({
        ...d,
        teachers: d.teachers.map((t) => (t.email.toLowerCase() === email.toLowerCase() ? { ...t, password } : t)),
      })),
    [update],
  )

  const updateProfile = useCallback(
    (patch: Partial<Omit<Teacher, 'id' | 'password'>>) =>
      update((d) => ({ ...d, teachers: d.teachers.map((t) => (t.id === session.teacherId ? { ...t, ...patch } : t)) })),
    [session.teacherId, update],
  )

  const setYear = useCallback((year: number) => setSession((s) => ({ ...s, year })), [])

  // ------------------------------------------------------------ assignments
  const myAssignments = useMemo(
    () => data.assignments.filter((a) => a.teacherId === session.teacherId),
    [data.assignments, session.teacherId],
  )

  const availableYears = useMemo(() => {
    const years = new Set([currentAcademicYear(), session.year, ...myAssignments.map((a) => a.academicYear)])
    return [...years].sort((a, b) => b - a)
  }, [myAssignments, session.year])

  const createAssignment = useCallback(
    (input: Omit<Assignment, 'id' | 'teacherId' | 'studentIds'>, copyFromId?: Id): Result => {
      if (!session.teacherId) return { ok: false, error: 'Sesión no iniciada.' }
      const duplicate = myAssignments.some(
        (a) =>
          a.academicYear === input.academicYear &&
          a.subjectName.toLowerCase() === input.subjectName.toLowerCase() &&
          a.stage === input.stage &&
          a.level === input.level &&
          a.groupName.toLowerCase() === input.groupName.toLowerCase(),
      )
      if (duplicate) return { ok: false, error: 'Ya impartes esta asignatura a este grupo en el curso seleccionado.' }

      const id = newId('asg')
      update((d) => {
        const next: GradeBookData = {
          ...d,
          assignments: [...d.assignments, { ...input, id, teacherId: session.teacherId!, studentIds: [] }],
        }
        if (!copyFromId) return next
        // UC-010: copy criteria, units with their links and tools — never students or grades.
        const critMap = new Map<Id, Id>()
        const unitMap = new Map<Id, Id>()
        const criteria = d.criteria
          .filter((c) => c.assignmentId === copyFromId)
          .map((c) => {
            const cid = newId('c')
            critMap.set(c.id, cid)
            return { ...c, id: cid, assignmentId: id }
          })
        const units = d.units
          .filter((u) => u.assignmentId === copyFromId)
          .map((u) => {
            const uid = newId('u')
            unitMap.set(u.id, uid)
            return { ...u, id: uid, assignmentId: id, criterionIds: u.criterionIds.map((c) => critMap.get(c)!).filter(Boolean) }
          })
        const tools = d.tools
          .filter((t) => unitMap.has(t.unitId))
          .map((t) => ({ ...t, id: newId('i'), unitId: unitMap.get(t.unitId)! }))
        return {
          ...next,
          criteria: [...next.criteria, ...criteria],
          units: [...next.units, ...units],
          tools: [...next.tools, ...tools],
        }
      })
      return { ok: true, id }
    },
    [myAssignments, session.teacherId, update],
  )

  const updateAssignment = useCallback(
    (id: Id, patch: Partial<Pick<Assignment, 'subjectName' | 'stage' | 'level' | 'groupName'>>): Result => {
      const current = myAssignments.find((a) => a.id === id)
      if (!current) return { ok: false, error: 'Asignatura no encontrada.' }
      const merged = { ...current, ...patch }
      const duplicate = myAssignments.some(
        (a) =>
          a.id !== id &&
          a.academicYear === merged.academicYear &&
          a.subjectName.toLowerCase() === merged.subjectName.toLowerCase() &&
          a.stage === merged.stage &&
          a.level === merged.level &&
          a.groupName.toLowerCase() === merged.groupName.toLowerCase(),
      )
      if (duplicate) return { ok: false, error: 'Ya impartes esta asignatura a este grupo en el curso seleccionado.' }
      update((d) => ({ ...d, assignments: d.assignments.map((a) => (a.id === id ? merged : a)) }))
      return { ok: true, id }
    },
    [myAssignments, update],
  )

  /** UC-009: deletes the subject for this group and year, with its units, tools, criteria and grades. */
  const deleteAssignment = useCallback(
    (id: Id) =>
      update((d) => {
        const unitIds = new Set(d.units.filter((u) => u.assignmentId === id).map((u) => u.id))
        const toolIds = new Set(d.tools.filter((t) => unitIds.has(t.unitId)).map((t) => t.id))
        return {
          ...d,
          assignments: d.assignments.filter((a) => a.id !== id),
          units: d.units.filter((u) => !unitIds.has(u.id)),
          tools: d.tools.filter((t) => !toolIds.has(t.id)),
          criteria: d.criteria.filter((c) => c.assignmentId !== id),
          grades: withoutGrades(d.grades, toolIds),
        }
      }),
    [update],
  )

  // --------------------------------------------------------------- students
  const nextStudentCode = (d: GradeBookData) => {
    const used = new Set(d.students.map((s) => s.code))
    let n = d.students.length + 1
    while (used.has(`N${String(n).padStart(3, '0')}`)) n++
    return `N${String(n).padStart(3, '0')}`
  }

  const addStudents = useCallback(
    (assignmentId: Id, inputs: { name: string; surname: string; code?: string }[]) =>
      update((d) => {
        const created: Student[] = []
        for (const input of inputs) {
          const draft = { ...d, students: [...d.students, ...created] }
          created.push({
            id: newId('s'),
            code: input.code?.trim() || nextStudentCode(draft),
            name: input.name.trim(),
            surname: input.surname.trim(),
          })
        }
        return {
          ...d,
          students: [...d.students, ...created],
          assignments: d.assignments.map((a) =>
            a.id === assignmentId ? { ...a, studentIds: [...a.studentIds, ...created.map((s) => s.id)] } : a,
          ),
        }
      }),
    [update],
  )

  const updateStudent = useCallback(
    (id: Id, patch: Partial<Omit<Student, 'id'>>) =>
      update((d) => ({ ...d, students: d.students.map((s) => (s.id === id ? { ...s, ...patch } : s)) })),
    [update],
  )

  /** UC-014: removes the student and their grades from this group only. */
  const removeStudent = useCallback(
    (assignmentId: Id, studentId: Id) =>
      update((d) => {
        const unitIds = new Set(d.units.filter((u) => u.assignmentId === assignmentId).map((u) => u.id))
        const toolIds = new Set(d.tools.filter((t) => unitIds.has(t.unitId)).map((t) => t.id))
        return {
          ...d,
          assignments: d.assignments.map((a) =>
            a.id === assignmentId ? { ...a, studentIds: a.studentIds.filter((s) => s !== studentId) } : a,
          ),
          grades: withoutGrades(d.grades, toolIds, new Set([studentId])),
        }
      }),
    [update],
  )

  // ------------------------------------------------------------------ units
  const createUnit = useCallback(
    (input: Omit<Unit, 'id' | 'order'>): Id => {
      const id = newId('u')
      update((d) => {
        const order = Math.max(0, ...d.units.filter((u) => u.assignmentId === input.assignmentId).map((u) => u.order)) + 1
        return { ...d, units: [...d.units, { ...input, id, order }] }
      })
      return id
    },
    [update],
  )

  const updateUnit = useCallback(
    (id: Id, patch: Partial<Omit<Unit, 'id' | 'assignmentId'>>) =>
      update((d) => ({ ...d, units: d.units.map((u) => (u.id === id ? { ...u, ...patch } : u)) })),
    [update],
  )

  /** UC-019: deletes the unit with its tools and scores; criteria lose the link. */
  const deleteUnit = useCallback(
    (id: Id) =>
      update((d) => {
        const toolIds = new Set(d.tools.filter((t) => t.unitId === id).map((t) => t.id))
        return {
          ...d,
          units: d.units.filter((u) => u.id !== id),
          tools: d.tools.filter((t) => !toolIds.has(t.id)),
          grades: withoutGrades(d.grades, toolIds),
        }
      }),
    [update],
  )

  // ------------------------------------------------------------------ tools
  const createTool = useCallback(
    (input: Omit<AssessmentTool, 'id'>): Id => {
      const id = newId('i')
      update((d) => ({ ...d, tools: [...d.tools, { ...input, id }] }))
      return id
    },
    [update],
  )

  const updateTool = useCallback(
    (id: Id, patch: Partial<Omit<AssessmentTool, 'id' | 'unitId'>>) =>
      update((d) => ({ ...d, tools: d.tools.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
    [update],
  )

  const deleteTool = useCallback(
    (id: Id) =>
      update((d) => ({
        ...d,
        tools: d.tools.filter((t) => t.id !== id),
        grades: withoutGrades(d.grades, new Set([id])),
      })),
    [update],
  )

  // --------------------------------------------------------------- criteria
  const addCriteria = useCallback(
    (assignmentId: Id, inputs: { code: string; description: string }[]) =>
      update((d) => ({
        ...d,
        criteria: [
          ...d.criteria,
          ...inputs.map((c) => ({ id: newId('c'), assignmentId, code: c.code.trim(), description: c.description.trim() })),
        ],
      })),
    [update],
  )

  /** UC-021: updates code/description and the set of linked units. */
  const updateCriterion = useCallback(
    (id: Id, patch: Partial<Pick<Criterion, 'code' | 'description'>>, unitIds?: Id[]) =>
      update((d) => ({
        ...d,
        criteria: d.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        units: unitIds
          ? d.units.map((u) => {
              const has = u.criterionIds.includes(id)
              const want = unitIds.includes(u.id)
              if (has === want) return u
              return { ...u, criterionIds: want ? [...u.criterionIds, id] : u.criterionIds.filter((c) => c !== id) }
            })
          : d.units,
      })),
    [update],
  )

  /** UC-022: deletes the criterion and its links (not tools or scores). */
  const deleteCriterion = useCallback(
    (id: Id) =>
      update((d) => ({
        ...d,
        criteria: d.criteria.filter((c) => c.id !== id),
        units: d.units.map((u) => ({ ...u, criterionIds: u.criterionIds.filter((c) => c !== id) })),
      })),
    [update],
  )

  /** UC-024: stores the whole unit × criterion matrix of an assignment. `links[criterionId] = unitIds`. */
  const saveCriteriaLinks = useCallback(
    (assignmentId: Id, links: Record<Id, Id[]>) =>
      update((d) => ({
        ...d,
        units: d.units.map((u) =>
          u.assignmentId !== assignmentId
            ? u
            : {
                ...u,
                criterionIds: Object.entries(links)
                  .filter(([, unitIds]) => unitIds.includes(u.id))
                  .map(([criterionId]) => criterionId),
              },
        ),
      })),
    [update],
  )

  // ----------------------------------------------------------------- grades
  /** UC-030: stores the changed cells; `null` keeps the score pending. */
  const saveGrades = useCallback(
    (changes: GradeMap) => update((d) => ({ ...d, grades: { ...d.grades, ...changes } })),
    [update],
  )

  const resetDemoData = useCallback(() => {
    setData(createSeedData())
    setStudentImport(null)
    setCriteriaImport(null)
  }, [])

  return {
    data,
    teacher,
    lastSavedAt,
    toast,
    notify,
    dismissToast,
    // session & profile
    login,
    logout,
    register,
    resetPassword,
    updateProfile,
    // academic year
    year: session.year,
    setYear,
    availableYears,
    // assignments
    myAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    // students
    addStudents,
    updateStudent,
    removeStudent,
    studentImport,
    setStudentImport,
    // units & tools
    createUnit,
    updateUnit,
    deleteUnit,
    createTool,
    updateTool,
    deleteTool,
    // criteria
    addCriteria,
    updateCriterion,
    deleteCriterion,
    saveCriteriaLinks,
    criteriaImport,
    setCriteriaImport,
    // grades
    saveGrades,
    resetDemoData,
  }
}

export type GradeBookStore = ReturnType<typeof useGradeBookStore>

const GradeBookContext = createContext<GradeBookStore | null>(null)

export function GradeBookProvider({ children }: { children: ReactNode }) {
  const store = useGradeBookStore()
  return <GradeBookContext.Provider value={store}>{children}</GradeBookContext.Provider>
}

export function useGradeBook(): GradeBookStore {
  const ctx = useContext(GradeBookContext)
  if (!ctx) throw new Error('useGradeBook must be used inside <GradeBookProvider>')
  return ctx
}

export function useSession() {
  const { teacher, logout } = useGradeBook()
  return { teacher, logout }
}

export function useAcademicYear() {
  const { year, setYear, availableYears } = useGradeBook()
  return { year, setYear, availableYears }
}

export interface AssignmentData {
  assignment: Assignment
  students: Student[]
  /** Sorted by `order`. */
  units: Unit[]
  /** Sorted by code. */
  criteria: Criterion[]
  /** Tools of this assignment's units. */
  tools: AssessmentTool[]
  calc: CalcInput
}

/** Data of one assignment owned by the signed-in teacher (BRU-009), or null. */
export function useAssignmentData(assignmentId: Id | undefined): AssignmentData | null {
  const { data, myAssignments } = useGradeBook()
  return useMemo(() => {
    const assignment = myAssignments.find((a) => a.id === assignmentId)
    if (!assignment) return null
    const studentMap = new Map(data.students.map((s) => [s.id, s]))
    const students = assignment.studentIds
      .map((id) => studentMap.get(id))
      .filter((s): s is Student => !!s)
      // Enrolment order (identifier), as in the MOCK-010 / MOCK-022 lists.
      .sort((a, b) => a.code.localeCompare(b.code, 'es', { numeric: true }))
    const units = data.units.filter((u) => u.assignmentId === assignment.id).sort((a, b) => a.order - b.order)
    const unitIds = new Set(units.map((u) => u.id))
    const criteria = data.criteria
      .filter((c) => c.assignmentId === assignment.id)
      .sort((a, b) => compareCodes(a.code, b.code))
    const tools = data.tools.filter((t) => unitIds.has(t.unitId))
    return { assignment, students, units, criteria, tools, calc: { units, criteria, tools, grades: data.grades } }
  }, [assignmentId, data, myAssignments])
}

export { gradeKey }
