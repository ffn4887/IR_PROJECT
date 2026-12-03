import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { useGradeBook } from '../../context/GradeBookContext'
import { CORPORATE_DOMAIN } from '../../data/mockData'
import { paths } from '../../lib/routes'
import { AuthLayout } from './AuthLayout'
import { PasswordChecklist } from './PasswordChecklist'
import { corporateEmailError, firstFailedRule, isCorporateEmail } from './passwordRules'

/** MOCK-029 · UC-002 */
export function RegisterPage() {
  const { teacher, register } = useGradeBook()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', surname: '', email: '', password: '', confirm: '' })
  const [submitted, setSubmitted] = useState(false)
  const [exists, setExists] = useState(false)

  if (teacher) return <Navigate to={paths.subjects} replace />

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const errors = {
    name: form.name.trim() ? null : 'Escribe tu nombre.',
    surname: form.surname.trim() ? null : 'Escribe tus apellidos.',
    email: isCorporateEmail(form.email) ? null : `Solo el profesorado del centro puede crear una cuenta. ${corporateEmailError}`,
    password: firstFailedRule(form.password) ? `La contraseña no cumple: ${firstFailedRule(form.password)!.toLowerCase()}.` : null,
    confirm: form.confirm && form.confirm === form.password ? null : 'Las contraseñas no coinciden.',
  }
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    setExists(false)
    if (Object.values(errors).some(Boolean)) return
    const r = register({ name: form.name.trim(), surname: form.surname.trim(), email: form.email.trim().toLowerCase(), password: form.password })
    if (!r.ok) return setExists(true)
    navigate(paths.login, {
      state: { notice: `Hemos enviado un enlace de verificación a ${form.email.trim()}. En este entorno de ejemplo la cuenta ya está activada: ya puedes iniciar sesión.` },
    })
  }

  return (
    <AuthLayout title="Crear cuenta" description={`Regístrate con tu correo corporativo (@${CORPORATE_DOMAIN}) para empezar a evaluar.`}>
      {exists && (
        <Banner tone="error" title="Ya existe una cuenta con este correo">
          <span>
            <Link to={paths.login} className="font-semibold underline">Inicia sesión</Link> o{' '}
            <Link to={paths.recoverPassword} className="font-semibold underline">recupera tu contraseña</Link>.
          </span>
        </Banner>
      )}
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nombre" error={show('name')}>
            {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} autoComplete="given-name" value={form.name} onChange={set('name')} />}
          </Field>
          <Field label="Apellidos" error={show('surname')}>
            {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} autoComplete="family-name" value={form.surname} onChange={set('surname')} />}
          </Field>
        </div>
        <Field label="Correo corporativo" error={show('email')}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="email" autoComplete="email" placeholder={`nombre.apellidos@${CORPORATE_DOMAIN}`} value={form.email} onChange={set('email')} />}
        </Field>
        <Field label="Contraseña" error={show('password')}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />}
        </Field>
        <PasswordChecklist password={form.password} />
        <Field label="Confirmar contraseña" error={show('confirm')}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />}
        </Field>
        <Button type="submit" className="w-full">Crear cuenta</Button>
      </form>
      <Link to={paths.login} className="text-body-lg font-semibold text-primary hover:underline">Ya tengo cuenta · Iniciar sesión</Link>
    </AuthLayout>
  )
}
