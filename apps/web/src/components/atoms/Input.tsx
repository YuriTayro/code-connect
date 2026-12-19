import type { ComponentProps } from 'react'

export function Input(props: ComponentProps<'input'>) {
  return (
    <input
      className="h-10 w-full rounded bg-field px-4 text-[15px] text-ink-strong placeholder:text-ink-strong focus-visible:outline-2 focus-visible:outline-primary aria-invalid:outline-2 aria-invalid:outline-red-400"
      {...props}
    />
  )
}
