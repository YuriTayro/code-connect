import { Divider } from '../atoms/Divider'
import { SocialButton } from '../molecules/SocialButton'

export type SocialProvider = {
  id: string
  name: string
  iconSrc: string
  iconWidth: number
  iconHeight: number
}

type SocialLoginProps = {
  providers: SocialProvider[]
  onSelect: (providerId: string) => void
}

export function SocialLogin({ providers, onSelect }: SocialLoginProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Divider>ou entre com outras contas</Divider>
      <ul className="flex gap-6">
        {providers.map(({ id, ...provider }) => (
          <li key={id}>
            <SocialButton {...provider} onClick={() => onSelect(id)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
