export function CodeBlock({ code }: { code: string }) {
  return (
    <pre
      role="region"
      aria-label="Código"
      // A região rola: precisa receber foco pelo teclado.
      tabIndex={0}
      className="max-h-80 overflow-auto rounded-lg bg-surface p-4 font-mono text-base text-ink-soft shadow-xl focus-visible:outline-2 focus-visible:outline-primary"
    >
      <code>{code}</code>
    </pre>
  )
}
