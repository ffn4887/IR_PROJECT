import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Users } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, SelectInput } from '../../components/ui/Field'
import { PageHeading } from '../../components/layout/PageHeading'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { toCsv } from '../../utils/csv'
import { assignmentLabel, formatGrade, groupLabel, normalizeText, pluralize, scopeLabels, studentFullName } from '../../utils/format'
import { buildXlsx, downloadBlob } from '../../utils/xlsx'
import { formatPrecise, ScopeSelect, useGroupResults, useScope } from './shared'

type FileFormat = 'xlsx' | 'csv'

const slug = (s: string) => normalizeText(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function ExportPage() {
  const data = useSubjectPage('Exportar notas')
  const { assignment } = data
  const { notify } = useGradeBook()
  const [scope, setScope] = useScope()
  const [format, setFormat] = useState<FileFormat>('xlsx')
  /** Students the teacher unticked; pending students are always excluded (UC-034). */
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const results = useGroupResults(data, scope)

  const complete = results.filter((r) => r.breakdown.exportable !== null)
  const pending = results.length - complete.length
  const selected = complete.filter((r) => !excluded.has(r.student.id))

  // Rounding examples taken from the group itself (e.g. "4,75 → 5; 7,25 → 7").
  const examples = useMemo(() => {
    const seen = new Set<string>()
    const out: string[] = []
    for (const r of complete) {
      if (r.breakdown.final.status !== 'ok') continue
      const text = `${formatGrade(r.breakdown.final)} → ${r.breakdown.exportable}`
      if (!seen.has(text) && out.length < 3) {
        seen.add(text)
        out.push(text)
      }
    }
    return out
  }, [complete])

  const toggle = (id: string) =>
    setExcluded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const allSelected = complete.length > 0 && selected.length === complete.length

  const download = () => {
    const rows: (string | number)[][] = [
      ['Identificador', 'Apellidos', 'Nombre', 'Nota final'],
      ...selected.map((r) => [r.student.code, r.student.surname, r.student.name, r.breakdown.exportable as number]),
    ]
    const base = `notas-finales_${slug(assignment.subjectName)}_${slug(groupLabel(assignment))}_${slug(scopeLabels[scope])}_${assignment.academicYear}-${assignment.academicYear + 1}`
    if (format === 'xlsx') {
      downloadBlob(
        buildXlsx('Notas finales', rows) as BlobPart,
        `${base}.xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
    } else {
      // BOM so Excel opens the UTF-8 accents correctly; ";" is the Spanish Excel separator.
      downloadBlob(`﻿${toCsv(rows, ';')}`, `${base}.csv`, 'text/csv;charset=utf-8')
    }
    notify(`${pluralize(selected.length, 'nota final descargada', 'notas finales descargadas')}`)
  }

  const heading = (
    <PageHeading
      title="Exportar notas"
      description="Revisa las notas finales del grupo y descarga el archivo para registrarlas manualmente en Séneca."
      chip={assignmentLabel(assignment)}
    />
  )

  if (results.length === 0) {
    return (
      <>
        {heading}
        <EmptyState icon={Users} title="Todavía no hay alumnado" action={<ButtonLink to={paths.students(assignment.id)}>Ir a Alumnado</ButtonLink>}>
          No hay notas finales que exportar.
        </EmptyState>
      </>
    )
  }

  return (
    <>
      {heading}

      <Banner tone={pending > 0 ? 'warning' : 'info'} title="Notas finales para exportar">
        Se exportan {pluralize(selected.length, 'nota final', 'notas finales')} sin decimales.
        {pending > 0 && ` ${pending === 1 ? 'El estudiante pendiente se excluye' : `Los ${pending} estudiantes pendientes se excluyen`}.`} Las medias y
        los cálculos conservan todos sus decimales.
      </Banner>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 p-6">
          <CardHeader
            title="Revisión de notas finales"
            description={`${assignmentLabel(assignment)} · ${scopeLabels[scope]} · ${formatAcademicYear(assignment.academicYear)} · ${pluralize(complete.length, 'resultado completo', 'resultados completos')}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ScopeSelect
              value={scope}
              onChange={(s) => {
                setScope(s)
                setExcluded(new Set())
              }}
              className="w-44"
            />
            <Badge tone="primary">{pluralize(complete.length, 'resultado completo', 'resultados completos')}</Badge>
          </div>
          <p className="text-body text-muted">
            Sin redondeos intermedios. Sólo la nota final se redondea al entero más cercano
            {examples.length > 0 ? `: ${examples.join('; ')}.` : ' (0,5 hacia arriba).'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-body">
            <thead>
              <tr className="bg-sidebar text-left text-caption font-semibold text-muted uppercase">
                <th className="w-12 py-3 pl-6">
                  <input
                    type="checkbox"
                    aria-label="Seleccionar todos los resultados completos"
                    checked={allSelected}
                    disabled={complete.length === 0}
                    onChange={() => setExcluded(allSelected ? new Set(complete.map((r) => r.student.id)) : new Set())}
                    className="size-4 accent-primary"
                  />
                </th>
                <th className="px-3 py-3">Estudiante</th>
                <th className="px-3 py-3">Media</th>
                <th className="px-3 py-3">Final exportable</th>
                <th className="px-3 py-3">Desglose</th>
              </tr>
            </thead>
            <tbody>
              {results.map(({ student, breakdown }) => {
                const ok = breakdown.exportable !== null
                return (
                  <tr key={student.id} className={`border-t border-line ${ok ? '' : 'text-muted'}`}>
                    <td className="py-3 pl-6">
                      <input
                        type="checkbox"
                        aria-label={`Exportar ${studentFullName(student)}`}
                        checked={ok && !excluded.has(student.id)}
                        disabled={!ok}
                        onChange={() => toggle(student.id)}
                        className="size-4 accent-primary"
                      />
                    </td>
                    <td className={`px-3 py-3 ${ok ? 'text-ink' : ''}`}>{studentFullName(student)}</td>
                    <td className="px-3 py-3">{breakdown.final.status === 'ok' ? formatPrecise(breakdown.final.value.toNumber()) : '—'}</td>
                    <td className={`px-3 py-3 ${ok ? 'font-semibold text-ink' : ''}`}>{breakdown.exportable ?? '—'}</td>
                    <td className="px-3 py-3">
                      <Link to={`${paths.results(assignment.id, student.id)}&period=${scope}`} className={ok ? 'text-primary hover:underline' : 'hover:underline'}>
                        {ok
                          ? `Completo · ${pluralize(breakdown.criteria.length, 'criterio', 'criterios')}`
                          : breakdown.final.status === 'pending'
                            ? 'Pendiente · Sin nota final'
                            : 'Sin criterios evaluados'}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 border-t border-line p-6">
          <Field label="Formato del archivo">
            {({ id }) => (
              <SelectInput id={id} value={format} onChange={(e) => setFormat(e.target.value as FileFormat)}>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv · separador punto y coma)</option>
              </SelectInput>
            )}
          </Field>
          <Banner tone="info" title="Descarga para registro manual en Séneca">
            Descarga las {pluralize(selected.length, 'nota final entera', 'notas finales enteras')} para registrarlas manualmente en Séneca. No se envía ningún dato
            automáticamente.
          </Banner>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-sm text-label text-muted">Consulta el desglose de los resultados antes de descargar el archivo.</p>
            <Button icon={Download} onClick={download} disabled={selected.length === 0}>
              Descargar {pluralize(selected.length, 'nota final', 'notas finales')}
            </Button>
          </div>
        </div>
      </Card>
    </>
  )
}
