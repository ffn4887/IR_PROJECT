import { useEffect, useRef, useState } from 'react'
import { Paperclip, Sparkles, X } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { TextArea } from '../../components/ui/Field'
import { useSession } from '../../context/GradeBookContext'
import type { Criterion, Id, Unit } from '../../data/types'
import { formatTime } from '../../utils/format'
import { suggestLinks, type LinkProposal } from './aiSuggestions'

interface Message {
  id: number
  from: 'teacher' | 'ai'
  text: string
  time: Date
  proposals?: LinkProposal[]
  state?: 'open' | 'accepted' | 'discarded'
}

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

const unitLabel = (u: Unit) => `Unidad ${u.order}${u.isDraft ? ' · borrador' : ''}`

/** MOCK-019 right panel · "Sugerencias con IA" (UC-025, simulated). */
export function AiSuggestionsPanel({
  criteria,
  units,
  unlinked,
  onAccept,
}: {
  criteria: Criterion[]
  units: Unit[]
  unlinked: Criterion[]
  onAccept: (proposals: LinkProposal[]) => void
}) {
  const { teacher } = useSession()
  const online = useOnline()
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [thinking, setThinking] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const nextId = useRef(1)
  const initials = teacher ? `${teacher.name[0]}${teacher.surname[0]}`.toUpperCase() : 'TÚ'

  const send = () => {
    const request = text.trim()
    const attachments = files.length > 0 ? `\nAdjuntos: ${files.map((f) => f.name).join(', ')}` : ''
    setMessages((m) => [
      ...m,
      { id: nextId.current++, from: 'teacher', text: (request || 'Sugiere vínculos para los criterios sin unidad.') + attachments, time: new Date() },
    ])
    setText('')
    setThinking(true)
    setTimeout(() => {
      const proposals = suggestLinks(unlinked, units, `${request} ${files.map((f) => f.name).join(' ')}`)
      const byId = (id: Id) => criteria.find((c) => c.id === id)
      const unitById = (id: Id) => units.find((u) => u.id === id)!
      const reply =
        unlinked.length === 0
          ? 'Todos los criterios ya tienen al menos una unidad asociada. No hay vínculos pendientes que sugerir.'
          : proposals.length === 0
            ? 'La asignatura no tiene unidades todavía. Crea al menos una unidad para poder sugerir vínculos.'
            : proposals
                .map((p) => {
                  const u = unitById(p.unitId)
                  const reason =
                    p.sharedWords.length > 0
                      ? `Ambos tratan sobre ${p.sharedWords.join(' y ')}.`
                      : 'No encuentro una coincidencia clara; es la unidad que aún está en preparación.'
                  return `Sugiero asociar el criterio ${byId(p.criterionId)?.code} a la ${unitLabel(u)} (${u.name}). ${reason}`
                })
                .join('\n')
      setMessages((m) => [
        ...m,
        {
          id: nextId.current++,
          from: 'ai',
          text: reply,
          time: new Date(),
          proposals: proposals.length > 0 && unlinked.length > 0 ? proposals : undefined,
          state: 'open',
        },
      ])
      setThinking(false)
    }, 900)
  }

  const resolve = (id: number, state: 'accepted' | 'discarded') =>
    setMessages((m) => m.map((msg) => (msg.id === id ? { ...msg, state } : msg)))

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2.5">
        <Sparkles size={20} aria-hidden className="text-primary" />
        <h2 className="text-section font-semibold text-ink">Sugerencias con IA</h2>
      </div>
      <Badge className="self-start">{online ? 'Opcional · Requiere conexión' : 'Sin conexión · No disponible'}</Badge>
      <p className="text-body text-muted">
        Una ayuda para preparar los vínculos, no una decisión de evaluación. Tú revisas y confirmas cada propuesta.
      </p>

      <div className="flex flex-col gap-3 rounded-lg border border-line p-3" aria-live="polite">
        <div className="flex items-center justify-between text-body">
          <span className="font-semibold text-ink">Chat de planificación</span>
          <span className="text-label text-muted">{messages.length} mensajes</span>
        </div>
        {messages.length === 0 && (
          <p className="text-body text-muted">
            Describe la unidad o pega el temario y pide una sugerencia para los criterios sin unidad asociada.
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="flex gap-2.5">
            <span
              aria-hidden
              className={`flex size-8 shrink-0 items-center justify-center rounded-full text-label font-semibold ${m.from === 'ai' ? 'bg-primary-soft text-primary' : 'bg-chip text-ink'}`}
            >
              {m.from === 'ai' ? 'IA' : initials}
            </span>
            <div className={`flex min-w-0 flex-1 flex-col gap-2 rounded-lg border p-3 ${m.from === 'ai' ? 'border-line bg-primary-soft/60' : 'border-line bg-surface'}`}>
              <span className="text-label text-muted">
                {m.from === 'ai' ? 'Sugerencia automática' : `${teacher?.name ?? ''} ${teacher?.surname ?? ''}`} · {formatTime(m.time)}
              </span>
              <p className="text-body whitespace-pre-line text-ink">{m.text}</p>
              {m.proposals && m.state === 'open' && (
                <div className="flex flex-col gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      resolve(m.id, 'discarded')
                      const lastRequest = [...messages].reverse().find((x) => x.from === 'teacher')
                      setText(lastRequest?.text.replace(/\nAdjuntos:.*$/, '') ?? '')
                    }}
                  >
                    Modificar propuesta
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onAccept(m.proposals!)
                      resolve(m.id, 'accepted')
                    }}
                  >
                    Aceptar propuesta
                  </Button>
                </div>
              )}
              {m.state === 'accepted' && <span className="text-label font-semibold text-primary">Propuesta aplicada a la tabla · pendiente de guardar</span>}
              {m.state === 'discarded' && <span className="text-label text-muted">Propuesta descartada · ajusta tu petición</span>}
            </div>
          </div>
        ))}
        {thinking && <p className="text-body text-muted">La IA está preparando una sugerencia…</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="ai-request" className="text-body font-semibold text-ink">
          Pegar temario o instrucciones
        </label>
        <TextArea
          id="ai-request"
          rows={4}
          value={text}
          disabled={!online}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ej.: Unidad 3: Geometría en el entorno · Proyecto y presentación como actividad de evaluación."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={Paperclip} disabled={!online} onClick={() => fileInput.current?.click()}>
            Adjuntar PDF del temario
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf"
            multiple
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? [])
              setFiles((f) => [...f, ...picked])
              e.target.value = ''
            }}
          />
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1 rounded-sm bg-chip px-2 py-1 text-label text-ink">
              {f.name}
              <button type="button" aria-label={`Quitar ${f.name}`} className="cursor-pointer text-muted" onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}>
                <X size={12} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      </div>
      <Button className="self-start" disabled={!online || thinking} onClick={send}>
        Enviar y obtener sugerencia
      </Button>
      <p className="text-label text-muted">
        Aceptar prepara los vínculos; «Guardar cambios» los aplica. La IA nunca modifica las notas.
      </p>
    </Card>
  )
}
