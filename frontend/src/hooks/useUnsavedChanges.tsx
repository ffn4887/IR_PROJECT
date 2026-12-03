import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { ConfirmDialog } from '../components/ui/Modal'

/**
 * UC-024 exc. 5: warns before leaving a screen with unsaved changes.
 * Returns the dialog element to render (or null).
 */
export function useUnsavedChanges(dirty: boolean) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  if (blocker.state !== 'blocked') return null
  return (
    <ConfirmDialog
      title="Tienes cambios sin guardar"
      confirmLabel="Salir sin guardar"
      onConfirm={() => blocker.proceed()}
      onCancel={() => blocker.reset()}
    >
      <p>Si sales ahora, los cambios de esta pantalla se perderán. Pulsa «Cancelar» y después «Guardar cambios» para conservarlos.</p>
    </ConfirmDialog>
  )
}
