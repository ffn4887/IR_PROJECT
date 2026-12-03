import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { Banner } from '../../components/ui/Banner'
import { ButtonLink, Button } from '../../components/ui/Button'
import { paths } from '../../lib/routes'
import { AuthLayout } from './AuthLayout'

/** MOCK-003 · UC-003 step 3 */
export function CheckEmailPage() {
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const [resent, setResent] = useState(false)

  return (
    <AuthLayout
      title="Revisa tu correo"
      description={
        <>
          Si <strong className="text-ink">{email || 'tu correo'}</strong> pertenece a una cuenta del centro, recibirás un enlace para restablecer la contraseña.
        </>
      }
    >
      <ol className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4 text-body text-ink">
        <li>1. Abre el correo «Restablece tu contraseña» de Salesianos GradeBook.</li>
        <li>2. Pulsa el enlace (válido durante un tiempo limitado).</li>
        <li>3. Crea tu nueva contraseña y vuelve a iniciar sesión.</li>
      </ol>
      {resent && <Banner tone="info">Hemos reenviado el correo. Revisa también la carpeta de correo no deseado.</Banner>}
      <div className="flex flex-wrap items-center gap-4">
        <ButtonLink to={paths.login}>Volver a iniciar sesión</ButtonLink>
        <Button variant="ghost" onClick={() => setResent(true)}>Reenviar correo</Button>
      </div>
      <div className="flex flex-col gap-2 rounded-md border border-dashed border-line bg-surface p-4">
        <p className="text-label text-muted">Entorno de ejemplo · no se envían correos reales.</p>
        <ButtonLink variant="secondary" size="sm" icon={MailCheck} className="self-start" to={`${paths.resetPassword}?email=${encodeURIComponent(email)}`}>
          Abrir enlace del correo (simulación)
        </ButtonLink>
      </div>
    </AuthLayout>
  )
}
