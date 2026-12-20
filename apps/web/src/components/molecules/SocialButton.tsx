import { Button } from '../atoms/Button'

type SocialButtonProps = {
  name: string
  iconSrc: string
  iconWidth: number
  iconHeight: number
  onClick?: () => void
}

export function SocialButton({ name, iconSrc, iconWidth, iconHeight, onClick }: SocialButtonProps) {
  return (
    <Button variant="ghost" onClick={onClick}>
      <span className="flex flex-col items-center gap-1 text-xs">
        <span className="flex h-8 items-center">
          <img src={iconSrc} width={iconWidth} height={iconHeight} alt="" />
        </span>
        {name}
      </span>
    </Button>
  )
}
