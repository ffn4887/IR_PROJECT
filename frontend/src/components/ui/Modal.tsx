import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button } from './Button'

interface ModalProps {
  title: ReactNode
  onClose: () => void
  children: ReactNode
  eyebrow?: ReactNode
  eyebrowTone?: 'danger' | 'primary'
  width?: number
  footer?: ReactNode
}

/** Accessible dialog: Esc closes, focus moves inside, background is inert to clicks. */
export function Modal({ title, onClose, children, eyebrow, eyebrowTone = 'primary', width = 600, footer }: ModalProps) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close])')
    first?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ maxWidth: width }}
        className="relative flex max-h-[calc(100vh-2rem)] w-full flex-col gap-5 overflow-y-auto rounded-xl border border-line-strong bg-surface p-6 sm:p-8"
      >
        <button
          type="button"
          data-close
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 cursor-pointer rounded-md p-1 text-muted hover:bg-chip"
        >
          <X size={18} aria-hidden />
        </button>
        <div className="flex flex-col gap-2 pr-8">
          {eyebrow && (
            <p className={`text-caption font-semibold uppercase ${eyebrowTone === 'danger' ? 'text-danger' : 'text-primary'}`}>
              {eyebrow}
            </p>
          )}
          <h2 id={titleId} className="text-modal-title font-semibold text-ink">
            {title}
          </h2>
        </div>
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

interface ConfirmDialogProps {
  title: ReactNode
  /** Bold line under the title, e.g. "Matemáticas · 2.º ESO A · 2026 / 2027". */
  subject?: ReactNode
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  tone?: 'danger' | 'primary'
  eyebrow?: string
}

/** Figma "Confirmación · …" frames (600px, eyebrow "REVISAR ANTES DE CONTINUAR"). */
export function ConfirmDialog({
  title,
  subject,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
  tone = 'danger',
  eyebrow = 'Revisar antes de continuar',
}: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      eyebrow={eyebrow}
      eyebrowTone={tone}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" className="rounded-sm" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} className="rounded-sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {subject && <p className="text-body-lg font-semibold text-ink">{subject}</p>}
      <div className="flex flex-col gap-2 text-body-lg text-muted">{children}</div>
    </Modal>
  )
}
