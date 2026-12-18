import type { ReactNode } from 'react'

const sizes = {
  md: 'text-[15px]',
  lg: 'text-[22px]',
}

type TextProps = {
  size?: keyof typeof sizes
  children: ReactNode
}

export function Text({ size = 'md', children }: TextProps) {
  return <p className={sizes[size]}>{children}</p>
}
