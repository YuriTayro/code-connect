import type { ReactNode } from 'react'

export function Divider({ children }: { children?: ReactNode }) {
  return (
    <div className="flex w-full items-center gap-4 text-[15px] before:h-px before:flex-1 before:bg-ink/70 after:h-px after:flex-1 after:bg-ink/70">
      {children && <span>{children}</span>}
    </div>
  )
}
