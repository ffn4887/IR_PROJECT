import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { useGradeBook } from '../../context/GradeBookContext'
import { paths } from '../../lib/routes'
import { AuthLayout } from './AuthLayout'
import { PasswordChecklist } from './PasswordChecklist'
import { firstFailedRule } from './passwordRules'

/** MOCK-004 · UC-003 steps 4–6 */
export function ResetPasswordPage() {
  const { resetPassword } = useGradeBook()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (!email) {
    return (
      <AuthLayout title="Enlace no válido" description="El enlace no es válido o ha caducado.">
        <Banner tone="warning" title="No podemos restablecer la contraseña con este enlace">Solicita un enlace nuevo; caduca pasado un tiempo limitado.</Banner>
        <ButtonLink to={paths.recoverPassword} className="self-start">Solicitar un enlace nuevo</ButtonLink>
        <Link to={paths.login} className="text-body-lg font-semibold text-primary hover:underline">Volver a iniciar sesión</Link>
      </AuthLayout>
    )
  }

  const failed = firstFailedRule(password)
  const pwError = failed ? `La contraseña no cumple: ${failed.toLowerCase()}.` : null
  const confirmError = confirm === password && confirm ? null : 'Las contraseñas no coinciden.'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (pwError || confirmError) return
    resetPassword(email, password)
    navigate(paths.login, { state: { notice: 'Contraseña actualizada. Ya puedes iniciar sesión con la nueva contraseña.' } })
  }

  return (
    <AuthLayout title="Restablecer contraseña" description={<>Crea una nueva contraseña para <strong className="text-ink">{email}</strong> y vuelve a tu cuaderno docente.</>}>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Nueva contraseña" error={submitted ? pwError : null}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <PasswordChecklist password={password} />
        <Field label="Repite la contraseña" error={submitted ? confirmError : null}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
        <Button type="submit" className="w-full">Guardar contraseña y volver</Button>
      </form>
      <Link to={paths.login} className="text-body-lg font-semibold text-primary hover:underline">Volver a iniciar sesión</Link>
    </AuthLayout>
  )
}
