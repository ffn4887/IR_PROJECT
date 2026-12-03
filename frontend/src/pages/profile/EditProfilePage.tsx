import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, TextInput } from '../../components/ui/Field'
import { PageHeading } from '../../components/layout/PageHeading'
import { useAcademicYear, useGradeBook } from '../../context/GradeBookContext'
import { usePageHeader } from '../../context/PageHeaderContext'
import { formatAcademicYear } from '../../lib/academicYear'
import { paths } from '../../lib/routes'
import { assignmentLabel } from '../../utils/format'
import { corporateEmailError, isCorporateEmail } from '../auth/passwordRules'
import { TeacherAvatar } from './ProfilePage'

/** Resizes an image file to a 128×128 cover crop and returns a JPEG data URL. */
function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const size = 128
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const side = Math.min(img.width, img.height)
      canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => reject(new Error('Imagen no válida'))
    img.src = url
  })
}

/** MOCK-027 · UC-005 */
export function EditProfilePage() {
  const { teacher, updateProfile, logout, notify, myAssignments } = useGradeBook()
  const { year } = useAcademicYear()
  const navigate = useNavigate()
  usePageHeader([{ label: 'Mi perfil', to: paths.profile }, { label: 'Editar perfil' }])
  const [form, setForm] = useState({ name: teacher?.name ?? '', surname: teacher?.surname ?? '', email: teacher?.email ?? '' })
  const [photo, setPhoto] = useState<string | null>(teacher?.profilePicture ?? null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  if (!teacher) return null

  const mine = myAssignments.filter((a) => a.academicYear === year)
  const errors = {
    name: form.name.trim() ? null : 'Escribe tu nombre.',
    surname: form.surname.trim() ? null : 'Escribe tus apellidos.',
    email: isCorporateEmail(form.email) ? null : `El correo no es válido. ${corporateEmailError}`,
  }
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : null)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (Object.values(errors).some(Boolean)) return
    updateProfile({ name: form.name.trim(), surname: form.surname.trim(), email: form.email.trim().toLowerCase(), profilePicture: photo })
    notify('Perfil actualizado')
    navigate(paths.profile)
  }

  return (
    <>
      <PageHeading title="Editar perfil" description="Actualiza tus datos personales. La foto de perfil es opcional." chip={formatAcademicYear(year)} />
      <Card className="max-w-[930px] p-6 sm:p-8">
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
          <h2 className="text-card-title font-semibold text-ink">Información personal</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nombre" error={show('name')}>
              {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} value={form.name} onChange={set('name')} />}
            </Field>
            <Field label="Apellidos" error={show('surname')}>
              {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} value={form.surname} onChange={set('surname')} />}
            </Field>
          </div>
          <Field label="Correo docente" error={show('email')} hint="Debe ser tu correo corporativo del centro.">
            {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} type="email" value={form.email} onChange={set('email')} />}
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-body font-semibold text-ink">Foto de perfil · Opcional</span>
            <div className="flex flex-wrap items-center gap-4">
              <TeacherAvatar name={form.name || teacher.name} surname={form.surname || teacher.surname} picture={photo} />
              <label className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line bg-surface px-3.5 text-body-lg font-semibold text-primary hover:bg-primary-soft focus-within:outline-2 focus-within:outline-primary">
                {photo ? 'Cambiar foto' : 'Añadir foto'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    try {
                      setPhoto(await resizePhoto(file))
                      setPhotoError(null)
                    } catch {
                      setPhotoError('No hemos podido leer la imagen. Prueba con un JPG o PNG.')
                    }
                  }}
                />
              </label>
              {photo && <Button variant="ghost-danger" onClick={() => setPhoto(null)}>Quitar foto</Button>}
            </div>
            {photoError && <p className="text-label text-error">{photoError}</p>}
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-section font-semibold text-ink">Asignaturas y grupos · {formatAcademicYear(year)}</h2>
              <Link to={paths.subjects} className="text-body font-semibold text-primary hover:underline">Gestionar asignaturas y grupos</Link>
            </div>
            <div className="rounded-md border border-line bg-subtle p-4">
              {mine.length === 0 ? (
                <p className="text-body text-muted">No impartes asignaturas en este curso académico.</p>
              ) : (
                <ul className="flex flex-col gap-2 text-body-lg text-ink">{mine.map((a) => <li key={a.id}>{assignmentLabel(a)}</li>)}</ul>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <Button variant="secondary" className="text-danger" onClick={logout}>Cerrar sesión</Button>
            <div className="flex gap-3">
              <ButtonLink variant="secondary" to={paths.profile}>Cancelar</ButtonLink>
              <Button type="submit">Guardar cambios</Button>
            </div>
          </div>
        </form>
      </Card>
    </>
  )
}
