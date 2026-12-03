import type { ReactNode } from 'react'
import logo from '../../assets/logo-salesianos.png'

const highlights = ['Planifica unidades e instrumentos', 'Reutiliza tu método de evaluación', 'Revisa el progreso de tu alumnado']

/** Split layout of MOCK-001…004 / MOCK-029: branding on the left, form on the right. */
export function AuthLayout({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <aside className="flex flex-col justify-between gap-10 bg-primary px-8 py-10 text-surface lg:w-[40%] lg:max-w-[580px] lg:px-16 lg:py-16">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" className="size-8 object-contain" />
          <span className="text-card-title font-semibold leading-tight">Salesianos GradeBook</span>
        </div>
        <div className="hidden flex-col gap-6 lg:flex">
          <p className="text-[40px] leading-[1.5] font-semibold">La evaluación, con todo en su sitio.</p>
          <p className="text-section leading-relaxed text-surface/90">
            Tu cuaderno docente para organizar asignaturas, vincular criterios y registrar notas con una evaluación clara y
            trazable.
          </p>
          <ol className="flex flex-col gap-3 text-body-lg">
            {highlights.map((h, i) => (
              <li key={h} className="flex gap-3">
                <span className="text-surface/80">{String(i + 1).padStart(2, '0')}</span>
                {h}
              </li>
            ))}
          </ol>
        </div>
        <p className="hidden text-label lg:block">
          Salesianos Santísima Trinidad Sevilla
          <br />
          Acceso exclusivo para docentes
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[500px] flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-page-title font-semibold text-ink">{title}</h1>
            {description && <p className="text-body-lg text-muted">{description}</p>}
          </div>
          {children}
          {footer ?? <p className="text-caption text-muted">¿Necesitas ayuda? Contacta con la administración del centro.</p>}
        </div>
      </main>
    </div>
  )
}
