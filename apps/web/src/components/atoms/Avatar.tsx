export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-base font-semibold text-surface uppercase"
    >
      {name.trim().charAt(0)}
    </span>
  )
}
