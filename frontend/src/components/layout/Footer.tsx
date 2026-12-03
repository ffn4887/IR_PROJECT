import { useState } from 'react'
import { useAcademicYear, useGradeBook } from '../../context/GradeBookContext'
import { formatAcademicYearShort } from '../../lib/academicYear'
import { ConfirmDialog } from '../ui/Modal'

/** "Page footnote" row of the Figma frames, plus the demo-data reset. */
export function Footer() {
  const { year } = useAcademicYear()
  const { resetDemoData, notify } = useGradeBook()
  const [confirming, setConfirming] = useState(false)

  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 px-5 pt-1 pb-6 text-caption text-muted lg:px-9">
      <span>
        Entorno de ejemplo · Datos ficticios · Solo ves tus asignaturas y grupos ·{' '}
        <button type="button" onClick={() => setConfirming(true)} className="cursor-pointer underline hover:text-primary">
          Restaurar datos de ejemplo
        </button>
      </span>
      <span>Salesianos GradeBook · Curso {formatAcademicYearShort(year)}</span>
      {confirming && (
        <ConfirmDialog
          title="¿Restaurar los datos de ejemplo?"
          confirmLabel="Restaurar datos"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            resetDemoData()
            setConfirming(false)
            notify('Datos de ejemplo restaurados')
          }}
        >
          <p>
            Se borrarán todos los cambios guardados en este navegador (asignaturas, alumnado, unidades, criterios y notas)
            y se cargarán de nuevo los datos de los mockups. Tu sesión se mantiene.
          </p>
        </ConfirmDialog>
      )}
    </footer>
  )
}
