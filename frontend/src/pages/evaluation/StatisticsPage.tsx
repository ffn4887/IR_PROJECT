import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Users } from 'lucide-react'
import { ButtonLink } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeading } from '../../components/layout/PageHeading'
import { useGradeBook } from '../../context/GradeBookContext'
import { useSubjectPage } from '../../hooks/useSubjectPage'
import { paths } from '../../lib/routes'
import { Fraction, type GradeResult } from '../../utils/gradeCalculator'
import { assignmentLabel, formatGrade, formatNumber, formatTime, pluralize, scopeLabels, studentFullName } from '../../utils/format'
import { ScopeSelect, useGroupResults, useScope } from './shared'

/** Final-grade intervals (Spanish grading bands). Upper bound exclusive except the last. */
const BINS = [
  { label: '0–4,99', name: 'Insuficiente', from: 0, to: 5 },
  { label: '5–5,99', name: 'Suficiente', from: 5, to: 6 },
  { label: '6–6,99', name: 'Bien', from: 6, to: 7 },
  { label: '7–8,99', name: 'Notable', from: 7, to: 9 },
  { label: '9–10', name: 'Sobresaliente', from: 9, to: Infinity },
]

/** Bin by exact comparison on the unrounded fraction (no float edge cases at 4,99…/5). */
function binIndex(value: Fraction): number {
  return BINS.findIndex((b) => value.compare(Fraction.of(b.from)) >= 0 && (b.to === Infinity || value.compare(Fraction.of(b.to)) < 0))
}

const num = (r: GradeResult) => (r as { value: Fraction }).value

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card className="flex flex-col gap-2 p-5">
      <p className="text-body text-muted">{label}</p>
      <p className="text-page-title font-semibold text-ink">{value}</p>
      <p className="text-label text-muted">{detail}</p>
    </Card>
  )
}

function Meter({ label, value, display }: { label: string; value: number; display: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-3 text-body">
        <span className="font-semibold text-ink">{label}</span>
        <span className="text-muted">{display}</span>
      </div>
      <div
        className="h-1.5 rounded-full bg-chip"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={value}
        aria-valuetext={display}
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
      </div>
    </div>
  )
}

function DistributionChart({ counts, total }: { counts: number[]; total: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...counts)
  return (
    <figure className="flex flex-col gap-3">
      <div className="relative flex h-52 items-end gap-0.5 border-b border-line px-2" role="list" aria-label="Distribución de notas finales">
        {counts.map((count, i) => {
          const pct = total ? Math.round((count / total) * 100) : 0
          return (
            <div
              key={BINS[i].label}
              role="listitem"
              tabIndex={0}
              aria-label={`${BINS[i].label} (${BINS[i].name}): ${pluralize(count, 'estudiante', 'estudiantes')}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="relative flex h-full flex-1 cursor-default flex-col items-center justify-end gap-1.5 outline-none focus-visible:bg-primary-soft/40"
            >
              <span className="text-body font-semibold text-ink">{count}</span>
              <div
                className={`w-3/5 max-w-16 rounded-t-[4px] transition-opacity ${count ? 'bg-primary' : 'h-0.5 bg-line'} ${hover !== null && hover !== i ? 'opacity-60' : ''}`}
                style={count ? { height: `${(count / max) * 75}%` } : undefined}
              />
              {hover === i && (
                <div role="tooltip" className="absolute bottom-full z-10 mb-1 rounded-md border border-line bg-surface px-3 py-2 text-label whitespace-nowrap text-ink">
                  <span className="font-semibold">{BINS[i].name}</span> · {BINS[i].label}
                  <br />
                  {pluralize(count, 'estudiante', 'estudiantes')} · {pct} % de las notas completas
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="flex gap-0.5 px-2">
        {BINS.map((b) => (
          <span key={b.label} className="flex-1 text-center text-label text-muted">
            {b.label}
          </span>
        ))}
      </div>
    </figure>
  )
}

export function StatisticsPage() {
  const data = useSubjectPage('Estadísticas')
  const { assignment } = data
  const { lastSavedAt } = useGradeBook()
  const [scope, setScope] = useScope()
  const results = useGroupResults(data, scope)

  const complete = results.filter((r) => r.breakdown.final.status === 'ok')
  const withoutFinal = results.length - complete.length
  const finals = complete.map((r) => num(r.breakdown.final))
  const mean = finals.length ? finals.reduce((a, b) => a.add(b), Fraction.of(0)).div(Fraction.of(finals.length)) : null
  const min = finals.length ? finals.reduce((a, b) => (a.compare(b) <= 0 ? a : b)) : null
  const maxGrade = finals.length ? finals.reduce((a, b) => (a.compare(b) >= 0 ? a : b)) : null
  const recorded = results.reduce((n, r) => n + r.recorded, 0)
  const expected = results.reduce((n, r) => n + r.expected, 0)
  const counts = BINS.map((_, i) => finals.filter((f) => binIndex(f) === i).length)
  const fmt = (f: Fraction | null) => (f ? formatNumber(f.toNumber()) : '—')

  // Table: lowest averages first, students without final grade at the end.
  const rows = [...results].sort((a, b) => {
    const fa = a.breakdown.final
    const fb = b.breakdown.final
    if (fa.status === 'ok' && fb.status === 'ok') return fa.value.compare(fb.value)
    return fa.status === 'ok' ? -1 : fb.status === 'ok' ? 1 : 0
  })
  const period = `?period=${scope}`

  const heading = (
    <PageHeading
      title="Estadísticas"
      description="Vista de las notas finales del grupo para revisar su distribución y consultar el desglose individual."
      chip={assignmentLabel(assignment)}
    />
  )

  if (results.length === 0) {
    return (
      <>
        {heading}
        <EmptyState icon={Users} title="Todavía no hay alumnado" action={<ButtonLink to={paths.students(assignment.id)}>Ir a Alumnado</ButtonLink>}>
          Las estadísticas aparecen cuando el grupo tiene estudiantes con puntuaciones.
        </EmptyState>
      </>
    )
  }

  return (
    <>
      {heading}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ScopeSelect value={scope} onChange={setScope} className="w-44" />
        <p className="text-label text-muted">Actualizado con las notas guardadas · {formatTime(lastSavedAt)}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Media de resultados completos" value={fmt(mean)} detail={`${pluralize(complete.length, 'nota final', 'notas finales')} · ${withoutFinal} sin nota final`} />
        <Kpi
          label="Resultados completos"
          value={`${complete.length} de ${results.length}`}
          detail={`${Math.round((complete.length / results.length) * 100)} % del grupo · ${withoutFinal} sin nota final`}
        />
        <Kpi
          label="Puntuaciones registradas"
          value={expected ? `${Math.round((recorded / expected) * 100)} %` : '—'}
          detail={`${recorded} de ${expected} · ${expected - recorded} ${expected - recorded === 1 ? 'pendiente' : 'pendientes'}`}
        />
        <Kpi
          label="Notas pendientes"
          value={`${withoutFinal} sin nota final`}
          detail={pluralize(withoutFinal, 'estudiante sin nota final', 'estudiantes sin nota final')}
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
        <Card className="flex flex-col gap-5 p-6">
          <CardHeader title="Distribución de notas finales" description={`${pluralize(complete.length, 'nota final completa', 'notas finales completas')} · Intervalos sobre 10 · ${scopeLabels[scope]}`} />
          {complete.length === 0 ? (
            <p className="text-body text-muted">Aún no hay notas finales completas en este periodo.</p>
          ) : (
            <>
              <DistributionChart counts={counts} total={complete.length} />
              <p className="text-body text-muted">
                Media {fmt(mean)} · Mínimo {fmt(min)} · Máximo {fmt(maxGrade)}
              </p>
            </>
          )}
        </Card>
        <Card className="flex flex-col gap-5 p-6">
          <CardHeader
            title="Resumen de notas finales"
            description={`${pluralize(complete.length, 'nota final completa', 'notas finales completas')} · ${pluralize(withoutFinal, 'estudiante', 'estudiantes')} sin nota final`}
          />
          <Meter label="Notas finales completas" value={complete.length / results.length} display={`${complete.length} de ${results.length}`} />
          <Meter label="Media" value={mean ? mean.toNumber() / 10 : 0} display={fmt(mean)} />
          <Meter label="Mínimo" value={min ? min.toNumber() / 10 : 0} display={fmt(min)} />
          <Meter label="Máximo" value={maxGrade ? maxGrade.toNumber() / 10 : 0} display={fmt(maxGrade)} />
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="p-6">
          <CardHeader
            title="Resultados del grupo"
            description="Consulta la media sin redondear y el desglose individual de cada estudiante."
            actions={
              <Link to={`${paths.results(assignment.id)}${period}`} className="flex items-center gap-1 text-body-lg font-semibold text-primary hover:underline">
                Ver desglose <ArrowRight size={16} aria-hidden />
              </Link>
            }
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-body">
            <thead>
              <tr className="bg-sidebar text-left font-semibold text-muted">
                <th className="px-6 py-3">Estudiante</th>
                <th className="px-3 py-3">Media</th>
                <th className="px-3 py-3">Desglose</th>
                <th className="px-6 py-3">Acción</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ student, breakdown }) => (
                <tr key={student.id} className="border-t border-line">
                  <td className="px-6 py-3.5 font-semibold text-ink">{studentFullName(student)}</td>
                  <td className="px-3 py-3.5 text-ink">{breakdown.final.status === 'ok' ? formatGrade(breakdown.final) : <span className="text-muted">Sin nota final</span>}</td>
                  <td className="px-3 py-3.5 text-muted">
                    {breakdown.final.status === 'ok'
                      ? breakdown.units.map((u) => `U${u.unit.order}: ${formatGrade(u.result)}`).join(' · ')
                      : breakdown.final.status === 'pending'
                        ? `Falta nota final · ${breakdown.final.missing.join(', ')}`
                        : 'Sin criterios evaluados'}
                  </td>
                  <td className="px-6 py-3.5">
                    <Link
                      to={`${paths.results(assignment.id, student.id)}&period=${scope}`}
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Ver desglose <ArrowRight size={14} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
