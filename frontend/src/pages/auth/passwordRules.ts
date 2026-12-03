import { CORPORATE_DOMAIN } from '../../data/mockData'

/** UC-002 / UC-003: at least 12 characters combining letters, numbers and symbols. */
export const passwordRules = [
  { label: 'Al menos 12 caracteres', test: (p: string) => p.length >= 12 },
  { label: 'Contiene letras', test: (p: string) => /\p{L}/u.test(p) },
  { label: 'Contiene números', test: (p: string) => /\d/.test(p) },
  { label: 'Contiene símbolos', test: (p: string) => /[^\p{L}\d\s]/u.test(p) },
]

export function firstFailedRule(password: string): string | null {
  return passwordRules.find((r) => !r.test(password))?.label ?? null
}

export function isCorporateEmail(email: string): boolean {
  const e = email.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+$/.test(e) && e.endsWith(`@${CORPORATE_DOMAIN}`)
}

export const corporateEmailError = `Usa tu correo corporativo (@${CORPORATE_DOMAIN}).`
