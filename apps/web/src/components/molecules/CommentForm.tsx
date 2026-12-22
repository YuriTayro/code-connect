import { useId, useState, type FormEvent } from 'react'
import { Button } from '../atoms/Button'
import { Textarea } from '../atoms/Textarea'

type CommentFormProps = {
  label: string
  /** Devolve `true` se enviou; só então o campo é limpo. */
  onSubmit: (body: string) => Promise<boolean>
}

export function CommentForm({ label, onSubmit }: CommentFormProps) {
  const id = useId()
  const errorId = `${id}-error`
  const [body, setBody] = useState('')
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!body.trim()) {
      setError('Escreva um comentário.')
      return
    }
    setError(undefined)
    setPending(true)
    if (await onSubmit(body.trim())) setBody('')
    else setError('Não foi possível enviar. Tente novamente.')
    setPending(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 rounded-lg bg-surface p-4 text-ink">
      <label htmlFor={id} className="text-base">
        {label}
      </label>
      <Textarea
        id={id}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={1000}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="w-full max-w-40 self-end">
        <Button type="submit" disabled={pending}>
          Enviar
        </Button>
      </div>
    </form>
  )
}
