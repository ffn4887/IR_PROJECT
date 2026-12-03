import { useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import { Button } from './Button'

/** Drag & drop zone with a "Seleccionar CSV" button (MOCK-010, MOCK-019). */
export function FileDrop({
  onFile,
  fileName,
  hint = 'CSV en UTF-8',
  buttonLabel = 'Seleccionar CSV',
}: {
  onFile: (file: File) => void
  fileName?: string | null
  hint?: string
  buttonLabel?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const file = e.dataTransfer.files[0]
        if (file) onFile(file)
      }}
      className={`flex flex-wrap items-center gap-4 rounded-md border border-dashed p-4 ${over ? 'border-primary bg-primary-soft' : 'border-line bg-sidebar'}`}
    >
      <FileText size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-lg font-semibold text-ink">Arrastra aquí tu archivo CSV</span>
        <span className="truncate text-label text-muted">
          {fileName ? fileName : 'Sin archivo seleccionado'} · {hint}
        </span>
      </div>
      <Button onClick={() => input.current?.click()}>{buttonLabel}</Button>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv,text/plain"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}
