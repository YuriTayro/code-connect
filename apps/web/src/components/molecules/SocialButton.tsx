import { Button } from '../atoms/Button'

type SocialButtonProps = {
  name: string
  iconSrc: string
  onClick?: () => void
}

export function SocialButton({ name, iconSrc, onClick }: SocialButtonProps) {
  return (
    <Button variant="ghost" onClick={onClick}>
      <span className="flex flex-col items-center gap-1 text-[13px]">
        <span className="flex h-8 items-center">
          <img src={iconSrc} alt="" />
        </span>
        {name}
      </span>
    </Button>
  )
}
