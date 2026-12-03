import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { useGradeBook } from '../../context/GradeBookContext'
import { DEMO_EMAIL, DEMO_PASSWORD } from '../../data/mockData'
import { paths } from '../../lib/routes'
import { AuthLayout } from './AuthLayout'

/** MOCK-001 · UC-001 */
export function LoginPage() {
  const { teacher, login } = useGradeBook()
  const navigate = useNavigate()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (teacher) return <Navigate to={paths.subjects} replace />

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const result = login(email, password)
    if (result.ok) navigate(paths.subjects, { replace: true })
    else setError(result.error)
  }

  return (
    <AuthLayout title="Iniciar sesión" description="Entra con tu correo corporativo para acceder a tu espacio docente.">
      {notice && <Banner tone="info">{notice}</Banner>}
      {error && <Banner tone="error" title="No hemos podido iniciar sesión">{error} Revisa los datos e inténtalo de nuevo.</Banner>}
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Correo corporativo">
          {({ id, describedBy }) => (
            <TextInput id={id} aria-describedby={describedBy} type="email" autoComplete="email" required placeholder={`nombre.apellidos@colegio.edu`} value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field label="Contraseña">
          {({ id, describedBy }) => (
            <TextInput id={id} aria-describedby={describedBy} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        <Button type="submit" className="w-full">Entrar</Button>
      </form>
      <div className="flex flex-col items-start gap-3">
        <Link to={paths.recoverPassword} className="text-body-lg font-semibold text-primary hover:underline">He olvidado mi contraseña</Link>
        <Link to={paths.register} className="text-body-lg font-semibold text-primary hover:underline">No tengo cuenta · Crear cuenta</Link>
      </div>
      <div className="flex flex-col gap-2 rounded-md border border-dashed border-line bg-surface p-4">
        <p className="text-label text-muted">
          Entorno de ejemplo · Cuenta de demostración: <strong className="text-ink">{DEMO_EMAIL}</strong> / <strong className="text-ink">{DEMO_PASSWORD}</strong>
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => {
            const r = login(DEMO_EMAIL, DEMO_PASSWORD)
            if (r.ok) navigate(paths.subjects, { replace: true })
            else setError('La cuenta de ejemplo ha cambiado su contraseña. Restaura los datos de ejemplo o usa la recuperación.')
          }}
        >
          Entrar con la cuenta de ejemplo
        </Button>
      </div>
    </AuthLayout>
  )
}
