import type { ReactNode } from 'react'

const styles = {
  1: 'text-2xl font-semibold lg:text-3xl',
  2: 'text-xl',
}

type HeadingProps = {
  level?: keyof typeof styles
  children: ReactNode
}

export function Heading({ level = 1, children }: HeadingProps) {
  const Tag = `h${level}` as const

  return <Tag className={styles[level]}>{children}</Tag>
}
