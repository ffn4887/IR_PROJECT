import { Navigate, createBrowserRouter } from 'react-router-dom'
import { MainLayout } from './layouts/MainLayout'
import { SubjectGuard } from './components/layout/SubjectGuard'
// Diagram 1 · Access and authentication
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { RecoverPasswordPage } from './pages/auth/RecoverPasswordPage'
import { CheckEmailPage } from './pages/auth/CheckEmailPage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
// Diagram 2 · Subjects and profile
import { SubjectsPage } from './pages/subjects/SubjectsPage'
import { NewSubjectPage } from './pages/subjects/NewSubjectPage'
import { EditSubjectPage } from './pages/subjects/EditSubjectPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { EditProfilePage } from './pages/profile/EditProfilePage'
// Diagram 3 · Subject overview
import { SubjectOverviewPage } from './pages/subjects/SubjectOverviewPage'
// Diagram 4 · Students
import { StudentsPage } from './pages/students/StudentsPage'
import { StudentImportReviewPage } from './pages/students/StudentImportReviewPage'
import { NewStudentPage } from './pages/students/NewStudentPage'
import { EditStudentPage } from './pages/students/EditStudentPage'
// Diagram 5 · Units and instruments
import { UnitsPage } from './pages/units/UnitsPage'
import { NewUnitPage } from './pages/units/NewUnitPage'
import { EditUnitPage } from './pages/units/EditUnitPage'
import { NewToolPage } from './pages/units/NewToolPage'
import { EditToolModal } from './pages/units/EditToolModal'
// Diagram 6 · Criteria
import { CriteriaPage } from './pages/criteria/CriteriaPage'
import { CriteriaImportReviewPage } from './pages/criteria/CriteriaImportReviewPage'
import { EditCriterionPage } from './pages/criteria/EditCriterionPage'
// Diagram 7 · Evaluation and tracking
import { GradebookPage } from './pages/evaluation/GradebookPage'
import { ResultsPage } from './pages/evaluation/ResultsPage'
import { StatisticsPage } from './pages/evaluation/StatisticsPage'
import { ExportPage } from './pages/evaluation/ExportPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> }, // MOCK-001
  { path: '/register', element: <RegisterPage /> }, // MOCK-029
  { path: '/recover-password', element: <RecoverPasswordPage /> }, // MOCK-002
  { path: '/check-email', element: <CheckEmailPage /> }, // MOCK-003
  { path: '/reset-password', element: <ResetPasswordPage /> }, // MOCK-004

  {
    element: <MainLayout />,
    children: [
      { index: true, element: <Navigate to="/subjects" replace /> },
      { path: 'subjects', element: <SubjectsPage /> }, // MOCK-005
      { path: 'subjects/new', element: <NewSubjectPage /> }, // MOCK-006
      { path: 'profile', element: <ProfilePage /> }, // MOCK-026
      { path: 'profile/edit', element: <EditProfilePage /> }, // MOCK-027
      {
        path: 'subjects/:assignmentId',
        element: <SubjectGuard />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: 'edit', element: <EditSubjectPage /> }, // MOCK-008 + MOCK-009
          { path: 'overview', element: <SubjectOverviewPage /> }, // MOCK-007

          { path: 'students', element: <StudentsPage /> }, // MOCK-010
          { path: 'students/import-review', element: <StudentImportReviewPage /> }, // MOCK-011
          { path: 'students/new', element: <NewStudentPage /> }, // MOCK-012
          { path: 'students/:studentId/edit', element: <EditStudentPage /> }, // MOCK-013

          {
            path: 'units',
            element: <UnitsPage />, // MOCK-014
            children: [{ path: 'instruments/:toolId/edit', element: <EditToolModal /> }], // MOCK-018
          },
          { path: 'units/new', element: <NewUnitPage /> }, // MOCK-015
          { path: 'units/:unitId/edit', element: <EditUnitPage /> }, // MOCK-016
          { path: 'units/:unitId/instruments/new', element: <NewToolPage /> }, // MOCK-017

          { path: 'criteria', element: <CriteriaPage /> }, // MOCK-019
          { path: 'criteria/import-review', element: <CriteriaImportReviewPage /> }, // MOCK-020
          { path: 'criteria/:criterionId/edit', element: <EditCriterionPage /> }, // MOCK-021

          { path: 'gradebook', element: <GradebookPage /> }, // MOCK-022
          { path: 'results', element: <ResultsPage /> }, // MOCK-023
          { path: 'statistics', element: <StatisticsPage /> }, // MOCK-024
          { path: 'export', element: <ExportPage /> }, // MOCK-025
        ],
      },
      { path: '*', element: <Navigate to="/subjects" replace /> },
    ],
  },
])
