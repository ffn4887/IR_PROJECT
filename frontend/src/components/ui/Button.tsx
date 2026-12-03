import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'ghost-danger'
export type ButtonSize = 'md' | 'sm'

const base =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-surface hover:bg-primary-deep',
  secondary: 'border border-line bg-surface text-primary hover:bg-primary-soft',
  danger: 'bg-danger-solid text-surface hover:bg-danger',
  ghost: 'text-primary hover:underline',
  'ghost-danger': 'text-danger hover:underline',
}

const sizes: Record<ButtonSize, string> = {
  md: 'h-10 px-3.5 text-body-lg',
  sm: 'h-8 px-3 text-body',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  const padding = variant.startsWith('ghost') ? 'h-auto px-0' : sizes[size]
  const text = variant.startsWith('ghost') ? (size === 'sm' ? 'text-body' : 'text-body-lg') : ''
  return [base, variants[variant], padding, text, extra].filter(Boolean).join(' ')
}

interface CommonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden />}
      {children}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  children,
  className = '',
  ...rest
}: CommonProps & LinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden />}
      {children}
    </Link>
  )
}
