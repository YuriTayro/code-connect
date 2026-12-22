import type { ComponentProps, ReactNode } from 'react'

const variants = {
  primary:
    'h-13 w-full justify-center rounded-lg bg-primary text-lg font-semibold text-ink-strong hover:brightness-95 disabled:cursor-wait disabled:brightness-75',
  outline:
    'h-13 w-full justify-center rounded-lg border border-primary text-lg font-semibold text-primary hover:bg-white/10 disabled:cursor-wait disabled:brightness-75',
  ghost: 'rounded-lg p-1 text-ink hover:bg-white/10',
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variants
  icon?: ReactNode
}

export function Button({ variant = 'primary', icon, type = 'button', children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${variants[variant]}`}
      {...props}
    >
      {children}
      {icon}
    </button>
  )
}
