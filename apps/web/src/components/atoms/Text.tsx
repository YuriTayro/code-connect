import type { ReactNode } from 'react'

const sizes = {
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
}

type TextProps = {
  size?: keyof typeof sizes
  children: ReactNode
}

export function Text({ size = 'base', children }: TextProps) {
  return <p className={sizes[size]}>{children}</p>
}
