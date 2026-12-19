import type { ReactNode } from 'react'
import { Text } from '../atoms/Text'
import { TextLink } from '../atoms/TextLink'

const layouts = {
  stacked: { container: 'items-center gap-2', promptSize: 'md' },
  inline: { container: 'items-start md:flex-row md:items-center md:gap-2', promptSize: 'base' },
} as const

type AuthRedirectProps = {
  prompt: string
  linkLabel: string
  to: string
  icon?: ReactNode
  layout?: keyof typeof layouts
}

export function AuthRedirect({ prompt, linkLabel, to, icon, layout = 'stacked' }: AuthRedirectProps) {
  const { container, promptSize } = layouts[layout]

  return (
    <div className={`flex flex-col ${container}`}>
      <Text size={promptSize}>{prompt}</Text>
      <TextLink to={to} variant="primary">
        {linkLabel}
        {icon}
      </TextLink>
    </div>
  )
}
