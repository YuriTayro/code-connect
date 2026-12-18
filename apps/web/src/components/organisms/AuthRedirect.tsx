import type { ReactNode } from 'react'
import { Text } from '../atoms/Text'
import { TextLink } from '../atoms/TextLink'

type AuthRedirectProps = {
  prompt: string
  linkLabel: string
  to: string
  icon?: ReactNode
}

export function AuthRedirect({ prompt, linkLabel, to, icon }: AuthRedirectProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Text>{prompt}</Text>
      <TextLink to={to} variant="primary">
        {linkLabel}
        {icon}
      </TextLink>
    </div>
  )
}
