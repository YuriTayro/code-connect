import type { ReactNode } from 'react'
import { BackgroundSymbols } from '../atoms/BackgroundSymbols'
import { Heading } from '../atoms/Heading'
import { Text } from '../atoms/Text'

type ImageSize = { width: number; height: number }

type AuthTemplateProps = {
  bannerSrc: string
  bannerSize: ImageSize
  bannerSources?: (ImageSize & { media: string; srcSet: string })[]
  bannerAlt: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
  narrowForm?: boolean
}

export function AuthTemplate({
  bannerSrc,
  bannerSize,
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
      <div className="flex w-full max-w-82 flex-col gap-8 rounded-2xl bg-surface px-4 py-8 md:max-w-162 md:rounded-4xl md:px-15 md:py-14 lg:max-w-249 lg:flex-row lg:justify-between lg:gap-0 lg:px-19.5">
        <picture className="block lg:w-102 lg:shrink-0 lg:self-center">
          {bannerSources.map((source) => (
            <source key={source.media} {...source} />
          ))}
          <img
            {...bannerSize}
            src={bannerSrc}
            alt={bannerAlt}
            fetchPriority="high"
            className="mx-auto h-90 w-full object-cover object-bottom md:h-104 md:w-auto md:max-w-full lg:h-auto lg:w-full"
          />
        </picture>
        <div className="w-full md:px-6 lg:w-102.5 lg:self-center lg:px-8">
          <div className={narrowForm ? 'lg:mx-auto lg:max-w-79.5' : undefined}>
            <header className="flex flex-col gap-6">
              <Heading>{title}</Heading>
              <Text size="xl">{subtitle}</Text>
            </header>
            <div className={narrowForm ? 'mt-8 lg:mt-10' : 'mt-8'}>{children}</div>
          </div>
          {footer && <div className="mt-8 flex flex-col gap-6">{footer}</div>}
        </div>
      </div>
    </main>
  )
}
