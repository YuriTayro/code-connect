import type { ReactNode } from 'react'
import { BackgroundSymbols } from '../atoms/BackgroundSymbols'
import { Heading } from '../atoms/Heading'
import { Text } from '../atoms/Text'

type AuthTemplateProps = {
  bannerSrc: string
  bannerSources?: { media: string; srcSet: string }[]
  bannerAlt: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
  narrowForm?: boolean
}

export function AuthTemplate({
  bannerSrc,
  bannerSources = [],
  bannerAlt,
  title,
  subtitle,
  children,
  footer,
  narrowForm = false,
}: AuthTemplateProps) {
  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden p-4">
      <BackgroundSymbols />
      <div className="flex w-full max-w-[328px] flex-col gap-8 rounded-2xl bg-surface px-4 py-8 md:max-w-[648px] md:rounded-[32px] md:px-[60px] md:py-14 lg:max-w-[996px] lg:flex-row lg:justify-between lg:gap-0 lg:px-[78px]">
        <picture className="block lg:w-[407px] lg:shrink-0 lg:self-center">
          {bannerSources.map((source) => (
            <source key={source.media} {...source} />
          ))}
          <img
            src={bannerSrc}
            alt={bannerAlt}
            className="mx-auto h-[360px] w-full object-cover object-bottom md:h-[415px] md:w-auto md:max-w-full lg:h-auto lg:w-full"
          />
        </picture>
        <div className="w-full md:px-6 lg:w-[410px] lg:self-center lg:px-8">
          <div className={narrowForm ? 'lg:mx-auto lg:max-w-[318px]' : undefined}>
            <header className="flex flex-col gap-6">
              <Heading>{title}</Heading>
              <Text size="lg">{subtitle}</Text>
            </header>
            <div className={narrowForm ? 'mt-8 lg:mt-10' : 'mt-8'}>{children}</div>
          </div>
          {footer && <div className="mt-8 flex flex-col gap-6">{footer}</div>}
        </div>
      </div>
    </main>
  )
}
