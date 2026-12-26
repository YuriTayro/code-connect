import type { ReactNode } from 'react'
import { NavMenu } from '../organisms/NavMenu'

type AppTemplateProps = {
  isLoggedIn: boolean
  onLogout: () => void
  children: ReactNode
}

export function AppTemplate({ isLoggedIn, onLogout, children }: AppTemplateProps) {
  return (
    // O espaço de baixo evita que a barra fixa do menu cubra o conteúdo.
    <div className="mx-auto flex min-h-svh w-full max-w-308 flex-col gap-12 px-4 pt-14 pb-36 lg:flex-row lg:gap-6 lg:pb-14">
      <NavMenu isLoggedIn={isLoggedIn} onLogout={onLogout} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  )
}
