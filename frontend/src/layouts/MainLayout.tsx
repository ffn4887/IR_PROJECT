import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { ContextBar } from '../components/layout/ContextBar'
import { Footer } from '../components/layout/Footer'
import { Sidebar } from '../components/layout/Sidebar'
import { PageHeaderProvider, usePageHeaderState } from '../context/PageHeaderContext'
import { useSession } from '../context/GradeBookContext'
import { Toast } from '../components/ui/Toast'
import { paths } from '../lib/routes'

/**
 * Teacher workspace shell (Figma node 4:20972 / component "Navegación"):
 * fixed 224px sidebar + context bar (breadcrumbs, sync status) + page content + footnote.
 * Below `lg` the sidebar becomes an off-canvas drawer (NFRQ-017: desktop and mobile).
 */
export function MainLayout() {
  return (
    <PageHeaderProvider>
      <MainLayoutShell />
    </PageHeaderProvider>
  )
}

function MainLayoutShell() {
  const { teacher } = useSession()
  const { breadcrumbs, sync } = usePageHeaderState()
  const [menuOpen, setMenuOpen] = useState(false)

  // UC-036: once the session is closed only the log in / recovery screens are reachable.
  if (!teacher) return <Navigate to={paths.login} replace />

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <Sidebar />
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setMenuOpen(false)} aria-hidden />
          <div className="relative h-full w-fit">
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <ContextBar breadcrumbs={breadcrumbs} sync={sync} onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex flex-1 flex-col gap-6 px-5 pt-[30px] pb-6 lg:px-9">
          <Outlet />
        </main>
        <Footer />
      </div>
      <Toast />
    </div>
  )
}
