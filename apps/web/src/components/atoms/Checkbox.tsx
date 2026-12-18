import type { ComponentProps } from 'react'

export function Checkbox(props: Omit<ComponentProps<'input'>, 'type'>) {
  return (
    <span className="relative inline-flex size-5.5">
      <input
        type="checkbox"
        className="peer size-full cursor-pointer appearance-none rounded border-2 border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        {...props}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        className="pointer-events-none absolute inset-0.5 hidden text-primary peer-checked:block"
      >
        <path d="m4 12.5 5 5L20 6.5" />
      </svg>
    </span>
  )
}
