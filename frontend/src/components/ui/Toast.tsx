import { useEffect } from 'react'
import { CircleCheck } from 'lucide-react'
import { useGradeBook } from '../../context/GradeBookContext'

export function Toast() {
  const { toast, dismissToast } = useGradeBook()
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(dismissToast, 3500)
    return () => clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null
  return (
    <div
      role="status"
      key={toast.id}
      className="fixed right-6 bottom-6 z-50 flex max-w-sm items-center gap-2.5 rounded-md bg-primary-deep px-4 py-3 text-body font-semibold text-surface"
    >
      <CircleCheck size={18} aria-hidden />
      {toast.message}
    </div>
  )
}
