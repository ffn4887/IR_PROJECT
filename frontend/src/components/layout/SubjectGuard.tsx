import { Navigate, Outlet, useParams } from 'react-router-dom'
import { useAssignmentData } from '../../context/GradeBookContext'
import { paths } from '../../lib/routes'

/** BRU-009: only subjects taught by the signed-in teacher are reachable. */
export function SubjectGuard() {
  const { assignmentId } = useParams()
  const data = useAssignmentData(assignmentId)
  if (!data) return <Navigate to={paths.subjects} replace />
  return <Outlet />
}
