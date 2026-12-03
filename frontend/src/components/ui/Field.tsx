import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

const control =
  'w-full rounded-md border bg-surface px-3 text-body-lg text-ink placeholder:text-muted/70 focus:outline-2 focus:outline-offset-0 focus:outline-primary disabled:bg-chip disabled:text-muted'

function controlClass(invalid: boolean, extra = '') {
  return `${control} ${invalid ? 'border-2 border-error bg-error-soft' : 'border-line'} ${extra}`
}

interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: string | null
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode
  className?: string
}

/** Label + control + hint/error, wiring ids for accessibility. */
export function Field({ label, hint, error, children, className = '' }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const describedBy = error || hint ? hintId : undefined
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-body font-semibold text-ink">
        {label}
      </label>
      {children({ id, describedBy, invalid: !!error })}
      {error ? (
        <p id={hintId} className="text-label text-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-label text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }

export function TextInput({ invalid = false, className = '', ...rest }: InputProps) {
  return <input aria-invalid={invalid || undefined} className={controlClass(invalid, `h-10 ${className}`)} {...rest} />
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }

export function TextArea({ invalid = false, className = '', ...rest }: TextareaProps) {
  return <textarea aria-invalid={invalid || undefined} className={controlClass(invalid, `py-2.5 ${className}`)} {...rest} />
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }

export function SelectInput({ invalid = false, className = '', children, ...rest }: SelectProps) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-invalid={invalid || undefined}
        className={controlClass(invalid, 'h-10 cursor-pointer appearance-none pr-9 font-semibold')}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink" />
    </div>
  )
}
