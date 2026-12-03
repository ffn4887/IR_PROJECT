import { Check, Circle } from 'lucide-react'
import { passwordRules } from './passwordRules'

export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="flex flex-col gap-1" aria-label="Requisitos de la contraseña">
      {passwordRules.map((r) => {
        const ok = r.test(password)
        return (
          <li key={r.label} className={`flex items-center gap-2 text-label ${ok ? 'text-primary' : 'text-muted'}`}>
            {ok ? <Check size={14} aria-hidden /> : <Circle size={10} aria-hidden className="mx-0.5" />}
            {r.label}
            <span className="sr-only">{ok ? ' (cumplido)' : ' (pendiente)'}</span>
          </li>
        )
      })}
    </ul>
  )
}
