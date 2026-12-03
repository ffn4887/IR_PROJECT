import { NavLink, useParams } from 'react-router-dom'
import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronDown,
  Download,
  GitBranch,
  LayoutGrid,
  ListChecks,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import logo from '../../assets/logo-salesianos.png'
import { useAcademicYear, useAssignmentData, useSession } from '../../context/GradeBookContext'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { groupLabel } from '../../utils/format'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

/** Subject sections (MOCK-007 cards), in the order of the Figma "Navegación / Barra lateral" component. */
function subjectSections(id: string): NavItem[] {
  return [
    { label: 'Resumen', to: paths.subject(id), icon: LayoutGrid, end: true },
    { label: 'Alumnado', to: paths.students(id), icon: Users },
    { label: 'Unidades e instrumentos', to: paths.units(id), icon: BookOpen },
    { label: 'Criterios', to: paths.criteria(id), icon: GitBranch },
    { label: 'Cuaderno de notas', to: paths.gradebook(id), icon: Table2 },
    { label: 'Resultados y desglose', to: paths.results(id), icon: ListChecks },
    { label: 'Estadísticas', to: paths.statistics(id), icon: ChartNoAxesCombined },
    { label: 'Exportar notas', to: paths.exportGrades(id), icon: Download },
  ]
}

function navItemClass({ isActive }: { isActive: boolean }): string {
  return [
    'flex items-center gap-2.5 rounded-md p-2.5 text-body transition-colors',
    isActive
      ? 'bg-primary-soft font-semibold text-primary'
      : 'text-muted hover:bg-primary-soft/50 hover:text-ink',
  ].join(' ')
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink to={item.to} end={item.end} className={navItemClass}>
      <Icon size={18} strokeWidth={1.75} aria-hidden className="shrink-0" />
      <span>{item.label}</span>
    </NavLink>
  )
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { year, setYear, availableYears } = useAcademicYear()
  const { teacher, logout } = useSession()
  const { assignmentId } = useParams()
  const assignment = useAssignmentData(assignmentId)?.assignment

  const initials = teacher ? `${teacher.name[0] ?? ''}${teacher.surname[0] ?? ''}`.toUpperCase() : ''

  return (
    <aside
      className="flex h-full w-sidebar flex-col justify-between gap-8 overflow-y-auto border-r border-line bg-sidebar px-[18px] pt-[30px] pb-6"
      onClick={(e) => {
        if (onNavigate && (e.target as HTMLElement).closest('a')) onNavigate()
      }}
    >
      <div className="flex flex-col gap-[30px]">
        {/* Identity */}
        <div className="flex flex-col gap-3 px-2">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" className="size-8 shrink-0 object-contain" />
            <span className="text-brand font-semibold leading-tight text-ink">Salesianos GradeBook</span>
          </div>
          <p className="text-caption text-muted">Salesianos Santísima Trinidad Sevilla · Cuaderno docente</p>
        </div>

        {/* Academic context */}
        <div className="flex flex-col gap-2 px-2">
          <label htmlFor="academic-year" className="text-caption font-semibold uppercase text-muted">
            Curso académico
          </label>
          <div className="relative w-[172px]">
            <select
              id="academic-year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-10 w-full cursor-pointer appearance-none rounded-md border border-line bg-surface pr-9 pl-3 text-body font-semibold text-ink focus:outline-2 focus:outline-primary"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {formatAcademicYear(y)}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink"
            />
          </div>
        </div>

        {/* Destinations */}
        <nav aria-label="Navegación principal" className="flex flex-col gap-[18px]">
          <SidebarLink item={{ label: 'Mis asignaturas', to: paths.subjects, icon: LayoutGrid, end: true }} />

          {assignment && (
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5 border-y border-line-soft pt-[18px] pb-4">
                <span className="text-micro font-semibold uppercase text-muted">Asignatura actual</span>
                <span className="text-subject font-semibold text-primary">{assignment.subjectName}</span>
                <span className="text-label text-muted">{groupLabel(assignment)}</span>
              </div>
              <div className="flex flex-col gap-[5px]">
                {subjectSections(assignment.id).map((item) => (
                  <SidebarLink key={item.label} item={item} />
                ))}
              </div>
            </div>
          )}
        </nav>
      </div>

      {/* Teacher tools */}
      {teacher && (
        <div className="flex flex-col gap-1">
          <div className="flex gap-2.5 border-t border-line px-2 pt-[18px]">
            {teacher.profilePicture ? (
              <img src={teacher.profilePicture} alt="" className="size-8 shrink-0 rounded-full object-cover" />
            ) : (
              <div
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-label font-semibold text-ink"
              >
                {initials}
              </div>
            )}
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-body font-semibold text-ink">
                {teacher.name} {teacher.surname}
              </span>
              <span className="text-caption text-muted">Docente</span>
            </div>
          </div>
          <NavLink
            to={paths.profile}
            className="flex h-8 items-center pl-2 text-label font-semibold text-primary hover:underline"
          >
            Ver perfil
          </NavLink>
          <button
            type="button"
            onClick={logout}
            className="flex h-8 cursor-pointer items-center pl-2 text-left text-label font-semibold text-danger hover:underline"
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </aside>
  )
}
