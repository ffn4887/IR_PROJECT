import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GitBranch } from 'lucide-react'
import { PageHeading } from '../../components/layout/PageHeading'
import { Badge } from '../../components/ui/Badge'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, SelectInput } from '../../components/ui/Field'
import { FileDrop } from '../../components/ui/FileDrop'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useGradeBook } from '../../context/GradeBookContext'
import type { Criterion, Id } from '../../data/types'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { paths } from '../../lib/routes'
import { readUtf8, type SeparatorChoice } from '../../utils/csv'
import { assignmentLabel, pluralize } from '../../utils/format'
import { AiSuggestionsPanel } from './AiSuggestionsPanel'

type Links = Record<Id, Id[]>

const formatOptions: { value: SeparatorChoice; label: string }[] = [
  { value: 'auto', label: 'Detectar automáticamente' },
  { value: ',', label: 'Separado por comas (,)' },
  { value: ';', label: 'Separado por punto y coma (;)' },
  { value: '\t', label: 'Separado por tabuladores' },
]

const sameSet = (a: Id[], b: Id[]) => a.length === b.length && a.every((x) => b.includes(x))

/** MOCK-019 · Relación entre criterios y unidades */
export function CriteriaPage() {
  const { assignment, units, criteria } = useSubjectPage('Criterios', { sync: 'manual' })
  const { saveCriteriaLinks, deleteCriterion, setCriteriaImport, notify } = useGradeBook()
  const navigate = useNavigate()

  const saved = useMemo<Links>(
    () => Object.fromEntries(criteria.map((c) => [c.id, units.filter((u) => u.criterionIds.includes(c.id)).map((u) => u.id)])),
    [criteria, units],
  )
  const [draft, setDraft] = useState<Links>({})
  const links: Links = useMemo(() => {
    const merged: Links = { ...saved }
    for (const [id, unitIds] of Object.entries(draft)) if (id in merged) merged[id] = unitIds
    return merged
  }, [saved, draft])
  const dirty = criteria.some((c) => !sameSet(links[c.id], saved[c.id]))
  const guard = useUnsavedChanges(dirty)

  const unlinked = criteria.filter((c) => links[c.id].length === 0)

  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<SeparatorChoice>('auto')
  const [fileError, setFileError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Criterion | null>(null)

  const toggle = (criterionId: Id, unitId: Id) =>
    setDraft((d) => {
      const current = links[criterionId]
      return {
        ...d,
        [criterionId]: current.includes(unitId) ? current.filter((u) => u !== unitId) : [...current, unitId],
      }
    })

  const save = () => {
    saveCriteriaLinks(assignment.id, links)
    setDraft({})
    notify(unlinked.length > 0 ? `Vínculos guardados · ${pluralize(unlinked.length, 'criterio sigue', 'criterios siguen')} sin unidad` : 'Vínculos guardados')
  }

  const reviewFile = async (f: File) => {
    setFile(f)
    const text = await readUtf8(f)
    if (text === null) {
      setFileError('El archivo no está en UTF-8. Guárdalo con codificación UTF-8 y vuelve a seleccionarlo. No se ha importado nada.')
      return
    }
    setFileError(null)
    setCriteriaImport({ assignmentId: assignment.id, fileName: f.name, text })
    navigate(`${paths.criteriaImport(assignment.id)}?sep=${encodeURIComponent(format)}`)
  }

  return (
    <>
      <PageHeading
        title="Criterios"
        description="Vincula cada criterio a las unidades en las que se trabaja."
        chip={assignmentLabel(assignment)}
      />

      <Card className="flex flex-col gap-4 p-5">
        <CardHeader title="Importar criterios desde CSV" actions={<Badge>{assignmentLabel(assignment)}</Badge>} />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <FileDrop fileName={file?.name} onFile={reviewFile} />
          <div className="flex flex-col gap-2">
            <Field label="Formato del CSV">
              {(p) => (
                <SelectInput id={p.id} value={format} onChange={(e) => setFormat(e.target.value as SeparatorChoice)}>
                  {formatOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </SelectInput>
              )}
            </Field>
            <p className="text-label text-muted">
              Obligatorias: código y descripción.
              <br />
              Para filtrar un catálogo: asignatura y curso.
            </p>
            <p className="text-caption text-muted">Opciones: coma (,) · punto y coma (;) · tabulador</p>
          </div>
        </div>
        {fileError && <Banner tone="error">{fileError}</Banner>}
        <p className="text-body text-muted">
          Revisa los criterios aplicables antes de confirmar la importación. Los códigos existentes no se duplicarán.
        </p>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="overflow-hidden">
            <div className="p-5">
              <CardHeader
                title="Relación entre criterios y unidades"
                description="Marca una o varias unidades por criterio. Los vínculos son editables."
              />
            </div>
            {criteria.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState icon={GitBranch} title="La asignatura aún no tiene criterios">
                  Importa los criterios oficiales desde un CSV para empezar a vincularlos con las unidades.
                </EmptyState>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead className="bg-chip text-label font-semibold text-muted">
                    <tr>
                      <th scope="col" className="w-14 px-4 py-3 uppercase">N.º</th>
                      <th scope="col" className="px-2 py-3 uppercase">Criterio / Estado</th>
                      {units.map((u) => (
                        <th key={u.id} scope="col" className="w-28 px-2 py-3 align-bottom font-semibold">
                          <span className="block">U{u.order}{u.isDraft ? ' · borrador' : ''}</span>
                          <span className="block font-normal">{u.name}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {criteria.map((c) => {
                      const count = links[c.id].length
                      return (
                        <tr key={c.id} className="border-t border-line">
                          <td className="px-4 py-4 align-top text-body-lg font-semibold text-ink">{c.code}</td>
                          <td className="px-2 py-4 align-top">
                            <p className="text-body-lg font-semibold text-ink">{c.description}</p>
                            <p className={`mt-1 text-label ${count === 0 ? 'font-semibold text-warning-strong' : 'text-muted'}`}>
                              {count === 0 ? 'Sin unidad asociada' : pluralize(count, 'unidad asociada', 'unidades asociadas')}
                            </p>
                            <div className="mt-1.5 flex gap-4 text-label font-semibold">
                              <Link to={paths.editCriterion(assignment.id, c.id)} className="text-primary hover:underline">
                                Editar
                              </Link>
                              <button type="button" onClick={() => setDeleting(c)} className="cursor-pointer text-danger hover:underline">
                                Eliminar
                              </button>
                            </div>
                          </td>
                          {units.map((u) => (
                            <td key={u.id} className="px-2 py-4 text-center align-middle">
                              <input
                                type="checkbox"
                                checked={links[c.id].includes(u.id)}
                                onChange={() => toggle(c.id, u.id)}
                                aria-label={`Criterio ${c.code} en unidad ${u.order}: ${u.name}`}
                                className="size-[18px] cursor-pointer accent-primary"
                              />
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {units.length === 0 && criteria.length > 0 && (
              <p className="border-t border-line px-5 py-4 text-body text-muted">
                Crea unidades en «Unidades e instrumentos» para poder vincular los criterios.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
              <p className="text-body text-muted">
                {dirty ? 'Tienes cambios sin guardar. ' : ''}Los cambios se aplican al guardar.
              </p>
              <Button disabled={!dirty} onClick={save}>
                Guardar cambios
              </Button>
            </div>
          </Card>

          {unlinked.length > 0 && (
            <Banner
              tone="warning"
              title={
                unlinked.length === 1
                  ? `El criterio ${unlinked[0].code} todavía no tiene unidad asociada`
                  : `Los criterios ${unlinked.map((c) => c.code).join(', ')} todavía no tienen unidad asociada`
              }
            >
              <p>
                Pendiente de asociar una unidad. Mientras tanto no cuenta en la nota final y no se podrá calcular la nota
                final de la asignatura completa. Revisa el contenido y vincúlalo cuando corresponda.
              </p>
            </Banner>
          )}
        </div>

        <AiSuggestionsPanel
          criteria={criteria}
          units={units}
          unlinked={unlinked}
          onAccept={(proposals) =>
            setDraft((d) => {
              const next = { ...d }
              for (const p of proposals) {
                const current = next[p.criterionId] ?? links[p.criterionId] ?? []
                if (!current.includes(p.unitId)) next[p.criterionId] = [...current, p.unitId]
              }
              return next
            })
          }
        />
      </div>

      {deleting && (
        <ConfirmDialog
          title="¿Seguro que quieres eliminar este criterio?"
          subject={`${deleting.code} · ${deleting.description}`}
          confirmLabel="Eliminar criterio"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            deleteCriterion(deleting.id)
            notify(`Criterio ${deleting.code} eliminado`)
            setDeleting(null)
          }}
        >
          <p>
            Se eliminarán sus vínculos con las unidades, pero no los instrumentos ni las puntuaciones. Las notas se
            recalcularán. Esta acción no se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
      {guard}
    </>
  )
}
