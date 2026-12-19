import type { ReactNode } from 'react'
import { Heading } from '../atoms/Heading'
import { Text } from '../atoms/Text'

type AuthTemplateProps = {
  bannerSrc: string
  bannerAlt: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthTemplate({ bannerSrc, bannerAlt, title, subtitle, children, footer }: AuthTemplateProps) {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="flex w-full max-w-sm justify-center gap-10 rounded-[32px] bg-surface p-8 md:max-w-3xl lg:max-w-[62rem] lg:gap-17 lg:py-14 lg:pr-30 lg:pl-19">
        <img
          src={bannerSrc}
          alt={bannerAlt}
          className="hidden min-w-0 flex-1 self-center md:block lg:max-w-[407px]"
        />
        <div className="w-full max-w-80 shrink-0">
          <header className="flex flex-col gap-6">
            <Heading>{title}</Heading>
            <Text size="lg">{subtitle}</Text>
          </header>
          <div className="mt-10">{children}</div>
          {footer && <div className="mt-8 flex flex-col gap-8">{footer}</div>}
        </div>
      </div>
    </main>
  )
}
