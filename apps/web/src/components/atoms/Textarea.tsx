import type { ComponentProps } from 'react'

export function Textarea(props: ComponentProps<'textarea'>) {
  return (
    <textarea
      className="min-h-40 w-full rounded bg-field px-4 py-2 text-base text-ink-strong placeholder:text-ink-strong focus-visible:outline-2 focus-visible:outline-primary aria-invalid:outline-2 aria-invalid:outline-danger"
      {...props}
    />
  )
}
