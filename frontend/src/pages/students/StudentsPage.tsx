import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, UserPlus, Users } from 'lucide-react'
import { PageHeading } from '../../components/layout/PageHeading'
import { Badge } from '../../components/ui/Badge'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { FileDrop } from '../../components/ui/FileDrop'
import { ConfirmDialog } from '../../components/ui/Modal'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Student } from '../../data/types'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { readUtf8, separatorLabels, type SeparatorChoice } from '../../utils/csv'
import { assignmentLabel, normalizeText, pluralize, studentFullName } from '../../utils/format'

const separatorOptions = (Object.keys(separatorLabels) as SeparatorChoice[]).map((value) => ({
  value,
  label: separatorLabels[value],
}))

/** MOCK-010 · Alumnado */
export function StudentsPage() {
  const { assignment, students } = useSubjectPage('Alumnado')
  const { removeStudent, notify, setStudentImport } = useGradeBook()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [removing, setRemoving] = useState<Student | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [separator, setSeparator] = useState<SeparatorChoice>('auto')
  const [fileError, setFileError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = normalizeText(query)
    if (!q) return students
    return students.filter((s) => normalizeText(`${s.name} ${s.surname} ${s.code}`).includes(q))
  }, [query, students])

  const reviewImport = async () => {
    if (!file) return
    const text = await readUtf8(file)
    if (text === null) {
      setFileError('El archivo no está en UTF-8. Guárdalo con codificación UTF-8 y vuelve a seleccionarlo. No se ha importado nada.')
      return
    }
    setStudentImport({ assignmentId: assignment.id, fileName: file.name, text })
    navigate(`${paths.studentsImport(assignment.id)}?sep=${encodeURIComponent(separator)}`)
  }

  return (
    <>
      <PageHeading
        title="Alumnado"
        description="Gestiona el alumnado de esta asignatura. Añade estudiantes manualmente o importa un listado por CSV."
        chip={assignmentLabel(assignment)}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge>{pluralize(students.length, 'estudiante', 'estudiantes')}</Badge>
        <ButtonLink to={paths.newStudent(assignment.id)} variant="secondary" icon={UserPlus}>
          Añadir estudiante
        </ButtonLink>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="flex flex-col overflow-hidden">
          <div className="flex flex-col gap-4 p-5">
            <CardHeader title="Alumnado del grupo" description="Gestiona estudiantes manualmente o importa un listado por CSV." />
            <div className="relative">
              <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre"
                aria-label="Buscar por nombre"
                className="h-10 w-full rounded-md border border-line bg-surface pr-3 pl-10 text-body-lg text-ink placeholder:text-muted focus:outline-2 focus:outline-primary"
              />
            </div>
          </div>
          {students.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState icon={Users} title="Todavía no hay estudiantes">
                Añade estudiantes uno a uno o importa el listado exportado de Séneca.
              </EmptyState>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-chip text-body font-semibold text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Estudiante</th>
                  <th scope="col" className="hidden px-4 py-3 sm:table-cell">Identificador</th>
                  <th scope="col" className="px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-t border-line">
                    <td className="px-4 py-3.5 text-body-lg font-semibold text-ink">{studentFullName(s)}</td>
                    <td className="hidden px-4 py-3.5 text-body text-muted sm:table-cell">{s.code}</td>
                    <td className="px-4 py-3.5 text-body">
                      <Link to={paths.editStudent(assignment.id, s.id)} className="text-primary hover:underline">
                        Editar
                      </Link>
                      <span className="text-muted"> · </span>
                      <button type="button" onClick={() => setRemoving(s)} className="cursor-pointer text-primary hover:underline">
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr className="border-t border-line">
                    <td colSpan={3} className="px-4 py-6 text-center text-body text-muted">
                      Ningún estudiante coincide con «{query}».
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
          <p className="border-t border-line px-5 py-4 text-body text-muted">
            Quitar a alguien del grupo requiere confirmación. Se eliminarán sus datos de este grupo.
          </p>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <CardHeader
            title="Importar CSV"
            description="1. Configura el archivo. Después podrás revisar el alumnado antes de importarlo."
          />
          <FileDrop
            fileName={file?.name}
            buttonLabel={file ? 'Cambiar' : 'Seleccionar CSV'}
            onFile={(f) => {
              setFile(f)
              setFileError(null)
            }}
          />
          <div className="flex flex-col gap-2">
            <h3 className="text-body-lg font-semibold text-ink">Separador del CSV</h3>
            <SegmentedControl label="Separador del CSV" options={separatorOptions} value={separator} onChange={setSeparator} size="sm" />
          </div>
          <div className="flex flex-col gap-1 text-body text-muted">
            <p>Automático detecta coma, punto y coma o tabulador.</p>
            <p>Columnas: nombre y apellidos (o «Alumno/a» de Séneca) · Primera fila como cabecera · UTF-8.</p>
          </div>
          {fileError && <Banner tone="error">{fileError}</Banner>}
          <p className="text-label text-muted">Nada se añadirá hasta confirmar la vista previa.</p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              disabled={!file}
              onClick={() => {
                setFile(null)
                setSeparator('auto')
                setFileError(null)
              }}
            >
              Cancelar
            </Button>
            <Button disabled={!file} onClick={reviewImport}>
              Revisar importación
            </Button>
          </div>
        </Card>
      </div>

      {removing && (
        <ConfirmDialog
          title="¿Quitar a este estudiante del grupo?"
          subject={`${studentFullName(removing)} · ${assignmentLabel(assignment)}`}
          confirmLabel="Quitar del grupo"
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            removeStudent(assignment.id, removing.id)
            notify(`${studentFullName(removing)} se ha quitado del grupo`)
            setRemoving(null)
          }}
        >
          <p>
            Se eliminarán su matrícula y sus notas en este grupo. Sus datos en otros grupos no se modificarán. Esta acción no
            se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
