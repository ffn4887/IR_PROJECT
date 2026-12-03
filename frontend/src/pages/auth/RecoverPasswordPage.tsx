import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { CORPORATE_DOMAIN } from '../../data/mockData'
import { paths } from '../../lib/routes'
import { AuthLayout } from './AuthLayout'

/** MOCK-002 · UC-003 steps 1–3 (never reveals whether the e-mail is registered). */
export function RecoverPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Escribe un correo válido.')
    navigate(`${paths.checkEmail}?email=${encodeURIComponent(email.trim().toLowerCase())}`)
  }

  return (
    <AuthLayout title="Recuperar contraseña" description="Escribe tu correo corporativo y te enviaremos un enlace para crear una nueva contraseña.">
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Correo corporativo" error={error}>
          {({ id, describedBy, invalid }) => (
            <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="email" autoComplete="email" placeholder={`nombre.apellidos@${CORPORATE_DOMAIN}`} value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }} />
          )}
        </Field>
        <Button type="submit" className="w-full">Enviar enlace de recuperación</Button>
      </form>
      <Link to={paths.login} className="text-body-lg font-semibold text-primary hover:underline">Volver a iniciar sesión</Link>
      <p className="text-caption text-muted">
        Por seguridad, el enlace caduca pasado un tiempo. Si no tienes acceso a tu correo corporativo, contacta con la administración del centro.
      </p>
    </AuthLayout>
  )
}
