import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Download, Search, Users } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Banner } from '../../components/ui/Banner'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { SelectInput, TextInput } from '../../components/ui/Field'
import { PageHeading } from '../../components/layout/PageHeading'
import type { AssignmentData } from '../../context/GradeBookContext'
import { gradeKey } from '../../data/types'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import type { Fraction, GradeResult } from '../../utils/gradeCalculator'
import { assignmentLabel, formatGrade, groupLabel, normalizeText, pluralize, scopeLabels, studentFullName } from '../../utils/format'
import { formatPrecise, ScopeSelect, useGroupResults, useScope, type StudentResult } from './shared'

type ListFilter = 'all' | 'complete' | 'pending'

const value = (r: GradeResult) => (r as { value: Fraction }).value.toNumber()

function statusLine(r: StudentResult): string {
  const { final } = r.breakdown
  if (final.status === 'ok') return `Completo · ${pluralize(r.breakdown.criteria.length, 'criterio evaluado', 'criterios evaluados')}`
  if (final.status === 'pending') {
    const missing = r.expected - r.recorded
    return `Pendiente · ${pluralize(missing, 'puntuación pendiente', 'puntuaciones pendientes')}`
  }
  return 'Sin criterios evaluados'
}

export function ResultsPage() {
  const data = useSubjectPage('Resultados y desglose')
  const { assignment } = data
  const [scope, setScope] = useScope()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [listFilter, setListFilter] = useState<ListFilter>('all')
  const results = useGroupResults(data, scope)

  const complete = results.filter((r) => r.breakdown.final.status === 'ok').length
  const pending = results.filter((r) => r.breakdown.final.status === 'pending').length

  const visible = useMemo(() => {
    const q = normalizeText(query)
    return results
      .filter((r) => !q || normalizeText(`${studentFullName(r.student)} ${r.student.code}`).includes(q))
      .filter((r) => listFilter === 'all' || (listFilter === 'complete' ? r.breakdown.final.status === 'ok' : r.breakdown.final.status === 'pending'))
  }, [results, query, listFilter])

  const selectedId = params.get('student')
  const selected = results.find((r) => r.student.id === selectedId) ?? visible[0] ?? results[0]
  const select = (id: string) =>
    setParams(
      (p) => {
        p.set('student', id)
        return p
      },
      { replace: true },
    )

  const heading = (
    <PageHeading
      title="Resultados y desglose"
      description="De cada instrumento al resultado: un cálculo que puedes explicar."
      chip={assignmentLabel(assignment)}
    />
  )

  if (results.length === 0) {
    return (
      <>
        {heading}
        <EmptyState icon={Users} title="Todavía no hay alumnado" action={<ButtonLink to={paths.students(assignment.id)}>Ir a Alumnado</ButtonLink>}>
          Añade estudiantes y registra puntuaciones en el cuaderno para ver sus resultados.
        </EmptyState>
      </>
    )
  }

  return (
    <>
      {heading}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <ScopeSelect value={scope} onChange={setScope} className="w-44" />
          <SelectInput aria-label="Filtrar alumnado" value={listFilter} onChange={(e) => setListFilter(e.target.value as ListFilter)} className="w-48">
            <option value="all">Todo el alumnado</option>
            <option value="complete">Resultados completos</option>
            <option value="pending">Resultados pendientes</option>
          </SelectInput>
          <Badge>
            {complete} {complete === 1 ? 'completo' : 'completos'} · {pending} {pending === 1 ? 'pendiente' : 'pendientes'}
          </Badge>
        </div>
        <ButtonLink variant="secondary" icon={Download} to={`${paths.exportGrades(assignment.id)}?period=${scope}`}>
          Revisar exportación
        </ButtonLink>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,390px)_1fr]">
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 p-5">
              <div>
                <h2 className="text-section font-semibold text-ink">Resultados del grupo</h2>
                <p className="text-body text-muted">Medias sin redondear · Selecciona para ver el cálculo.</p>
              </div>
              <div className="relative">
                <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
                <TextInput
                  type="search"
                  aria-label="Buscar estudiante"
                  placeholder="Buscar estudiante"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <ul className="border-t border-line">
              {visible.length === 0 && <li className="px-5 py-6 text-body text-muted">Ningún estudiante coincide con la búsqueda.</li>}
              {visible.map((r) => {
                const active = r.student.id === selected?.student.id
                const ok = r.breakdown.final.status === 'ok'
                return (
                  <li key={r.student.id} className="border-b border-line last:border-b-0">
                    <button
                      type="button"
                      aria-current={active || undefined}
                      onClick={() => select(r.student.id)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left ${active ? 'bg-primary-soft' : 'hover:bg-sidebar'}`}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className={`text-body-lg text-ink ${active ? 'font-semibold' : ''}`}>{studentFullName(r.student)}</span>
                        <span className="text-caption text-muted">{statusLine(r)}</span>
                      </span>
                      <span className={`shrink-0 text-card-title ${ok ? 'font-semibold text-primary-deep' : 'text-body-lg font-semibold text-muted'}`}>
                        {ok ? formatPrecise(value(r.breakdown.final)) : r.breakdown.final.status === 'pending' ? 'Pendiente' : '—'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>
          {pending > 0 && (
            <Banner tone="warning" title="Resultados pendientes">
              Completa las puntuaciones que faltan en el{' '}
              <Link to={paths.gradebook(assignment.id)} className="font-semibold underline">
                cuaderno de notas
              </Link>{' '}
              para ver el cálculo final.
            </Banner>
          )}
        </div>

        {selected && <Breakdown data={data} result={selected} scopeLabel={scopeLabels[scope]} />}
      </div>
    </>
  )
}

function Breakdown({ data, result, scopeLabel }: { data: AssignmentData; result: StudentResult; scopeLabel: string }) {
  const { student, breakdown, recorded, expected } = result
  const { assignment, calc } = data
  const toolsOf = (unitId: string) => calc.tools.filter((t) => t.unitId === unitId)

  return (
    <Card className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-card-title font-semibold text-ink">{studentFullName(student)}</h2>
          <p className="text-label text-muted">
            {student.code} · {assignment.subjectName} · {groupLabel(assignment)} · {scopeLabel}
          </p>
        </div>
        <Badge tone={recorded === expected ? 'primary' : 'warning'}>
          {recorded} de {expected} puntuaciones
        </Badge>
      </div>

      {breakdown.units.length === 0 ? (
        <Banner tone="info">No hay unidades evaluables en este periodo.</Banner>
      ) : (
        <>
          {/* Step 1 */}
          <section className="flex flex-col gap-3">
            <div>
              <h3 className="text-section font-semibold text-ink">1 · De puntos a notas de unidad</h3>
              <p className="text-body text-muted">Sumamos los puntos, no la media de las notas de cada instrumento.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {breakdown.units.map(({ unit, result: ur, total }) => {
                const tools = toolsOf(unit.id)
                const counted = tools.filter((t) => t.classification !== 'DUMMY')
                const mandatory = tools.filter((t) => t.classification === 'MANDATORY')
                const pts = (id: string) => calc.grades[gradeKey(student.id, id)]
                return (
                  <div key={unit.id} className="flex flex-col gap-3 rounded-xl border border-line bg-sidebar p-4">
                    <p className="text-body-lg font-semibold text-ink">
                      U{unit.order} · {unit.name}
                    </p>
                    <dl className="flex flex-col gap-1.5 text-body">
                      {tools.map((t) => (
                        <div key={t.id} className="flex justify-between gap-3">
                          <dt className="text-muted">
                            {t.name}
                            {t.classification === 'EXTRA' && ' (extra)'}
                            {t.classification === 'DUMMY' && ' (no cuenta)'}
                          </dt>
                          <dd className={`font-semibold ${pts(t.id) == null && t.classification === 'MANDATORY' ? 'text-warning' : 'text-ink'}`}>
                            {pts(t.id) ?? '—'} / {t.maxPoints}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="border-t border-line pt-3">
                      {ur.status === 'ok' ? (
                        <>
                          <p className="text-label text-muted">
                            ({counted.map((t) => pts(t.id) ?? 0).join(' + ')}) / ({mandatory.map((t) => t.maxPoints).join(' + ')}) × 10
                            {ur.value.toNumber() === 10 && counted.some((t) => t.classification === 'EXTRA') && ' · máx. 10'}
                          </p>
                          <p className="text-card-title font-semibold text-primary">{formatGrade(ur)} / 10</p>
                        </>
                      ) : (
                        <p className="text-body text-warning">
                          Falta: {(ur as { missing: string[] }).missing.join(', ')} · nota sobre {total} puntos pendiente
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Step 2 */}
          <section className="flex flex-col gap-3">
            <div>
              <h3 className="text-section font-semibold text-ink">2 · De unidades a criterios</h3>
              <p className="text-body text-muted">Media aritmética de las unidades vinculadas a cada criterio.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-body">
                <thead>
                  <tr className="bg-sidebar text-left text-caption font-semibold text-muted uppercase">
                    <th className="px-3 py-3">Criterio</th>
                    <th className="px-3 py-3">Unidades</th>
                    <th className="px-3 py-3">Cálculo</th>
                    <th className="px-3 py-3 text-right">Nota</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.criteria.map(({ criterion, result: cr, units }) => (
                    <tr key={criterion.id} className="border-b border-line">
                      <td className="px-3 py-3 font-semibold text-ink" title={criterion.description}>
                        {criterion.code}
                      </td>
                      <td className="px-3 py-3 text-muted">{units.map((u) => `U${u.unit.order}`).join(' + ')}</td>
                      <td className="px-3 py-3 text-ink">
                        {cr.status === 'ok'
                          ? `${units.length > 1 ? '(' : ''}${units.map((u) => formatGrade(u.result)).join(' + ')}${units.length > 1 ? ')' : ''} / ${units.length}`
                          : `Pendiente: ${(cr as { missing: string[] }).missing.join(', ')}`}
                      </td>
                      <td className={`px-3 py-3 text-right font-semibold ${cr.status === 'ok' ? 'text-primary' : 'text-warning'}`}>
                        {cr.status === 'ok' ? formatGrade(cr) : 'Pendiente'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Steps 3 and 4 */}
          {breakdown.final.status === 'ok' ? (
            <>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-primary-deep px-5 py-4 text-surface">
                <div>
                  <p className="text-body-lg font-semibold">3 · Media calculada, sin redondear</p>
                  <p className="text-body opacity-85">
                    ({breakdown.criteria.map((c) => formatGrade(c.result)).join(' + ')}) / {pluralize(breakdown.criteria.length, 'criterio evaluado', 'criterios evaluados')}
                  </p>
                </div>
                <p className="text-page-title font-semibold">{formatPrecise(value(breakdown.final))}</p>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-primary-deep px-5 py-4 text-surface">
                <div>
                  <p className="text-body-lg font-semibold">4 · Nota final exportable</p>
                  <p className="text-body opacity-85">
                    {formatPrecise(value(breakdown.final))} → {breakdown.exportable} · Entero más cercano, desde 0,5 hacia arriba
                  </p>
                </div>
                <p className="text-page-title font-semibold">{breakdown.exportable}</p>
              </div>
            </>
          ) : breakdown.final.status === 'pending' ? (
            <Banner tone="warning" title="La nota final no se puede calcular todavía">
              Faltan puntuaciones en: {(breakdown.final as { missing: string[] }).missing.join(', ')}. Cuando las registres en el cuaderno,
              aquí verás la media sin redondear y la nota exportable.
            </Banner>
          ) : (
            <Banner tone="warning" title="Sin criterios evaluados">
              Vincula criterios a las unidades de este periodo para calcular la nota final.
            </Banner>
          )}
        </>
      )}

      <p className="text-caption text-muted">La media de criterios conserva todos los decimales. Sólo se redondea la nota final exportable.</p>
    </Card>
  )
}
