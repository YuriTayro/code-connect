type TabsProps<Value extends string> = {
  label: string
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
}

export function Tabs<Value extends string>({ label, options, value, onChange }: TabsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap justify-center gap-6">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="cursor-pointer rounded px-1 text-xl text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-pressed:font-semibold aria-pressed:text-primary aria-pressed:underline"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
