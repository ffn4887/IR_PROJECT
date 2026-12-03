/**
 * Route paths derived from the DAS navigation diagrams 1–7 (MOCK-001 … MOCK-029).
 * Subject-scoped routes are keyed by the Assignment id (subject taught to a group in a year).
 * Never hard-code paths in components: always use these helpers.
 */
export const paths = {
  // Diagram 1 · Access and authentication
  login: '/login', // MOCK-001
  register: '/register', // MOCK-029
  recoverPassword: '/recover-password', // MOCK-002
  checkEmail: '/check-email', // MOCK-003 (?email=)
  resetPassword: '/reset-password', // MOCK-004 (?email=)

  // Diagram 2 · Subjects and profile
  subjects: '/subjects', // MOCK-005
  newSubject: '/subjects/new', // MOCK-006
  editSubject: (id: string) => `/subjects/${id}/edit`, // MOCK-008 (+ MOCK-009 dialog)
  profile: '/profile', // MOCK-026
  editProfile: '/profile/edit', // MOCK-027

  // Diagram 3 · Subject overview (hub)
  subject: (id: string) => `/subjects/${id}/overview`, // MOCK-007

  // Diagram 4 · Students
  students: (id: string) => `/subjects/${id}/students`, // MOCK-010
  studentsImport: (id: string) => `/subjects/${id}/students/import-review`, // MOCK-011
  newStudent: (id: string) => `/subjects/${id}/students/new`, // MOCK-012
  editStudent: (id: string, studentId: string) => `/subjects/${id}/students/${studentId}/edit`, // MOCK-013

  // Diagram 5 · Units and instruments
  units: (id: string) => `/subjects/${id}/units`, // MOCK-014
  newUnit: (id: string) => `/subjects/${id}/units/new`, // MOCK-015 (?draft=<unitId> for "Preparar")
  editUnit: (id: string, unitId: string) => `/subjects/${id}/units/${unitId}/edit`, // MOCK-016
  newTool: (id: string, unitId: string) => `/subjects/${id}/units/${unitId}/instruments/new`, // MOCK-017
  editTool: (id: string, toolId: string) => `/subjects/${id}/units/instruments/${toolId}/edit`, // MOCK-018 (modal over MOCK-014)

  // Diagram 6 · Criteria
  criteria: (id: string) => `/subjects/${id}/criteria`, // MOCK-019
  criteriaImport: (id: string) => `/subjects/${id}/criteria/import-review`, // MOCK-020
  editCriterion: (id: string, criterionId: string) => `/subjects/${id}/criteria/${criterionId}/edit`, // MOCK-021

  // Diagram 7 · Evaluation and tracking
  gradebook: (id: string) => `/subjects/${id}/gradebook`, // MOCK-022
  results: (id: string, studentId?: string) =>
    `/subjects/${id}/results${studentId ? `?student=${encodeURIComponent(studentId)}` : ''}`, // MOCK-023
  statistics: (id: string) => `/subjects/${id}/statistics`, // MOCK-024
  exportGrades: (id: string) => `/subjects/${id}/export`, // MOCK-025
} as const
