import { Divider } from '../atoms/Divider'
import { SocialButton } from '../molecules/SocialButton'

export type SocialProvider = {
  id: string
  name: string
  iconSrc: string
}

type SocialLoginProps = {
  providers: SocialProvider[]
  onSelect: (providerId: string) => void
}

export function SocialLogin({ providers, onSelect }: SocialLoginProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <Divider>ou entre com outras contas</Divider>
      <ul className="flex gap-4">
        {providers.map(({ id, name, iconSrc }) => (
          <li key={id}>
            <SocialButton name={name} iconSrc={iconSrc} onClick={() => onSelect(id)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
