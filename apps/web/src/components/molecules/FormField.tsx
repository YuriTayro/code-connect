import { useId, type ComponentProps } from 'react'
import { Input } from '../atoms/Input'
import { Label } from '../atoms/Label'
import { Textarea } from '../atoms/Textarea'

type FormFieldProps = ComponentProps<'input'> & {
  label: string
  error?: string
  /** Usa uma área de texto; os atributos de `input` que ela aceita continuam valendo. */
  multiline?: boolean
}

export function FormField({ label, error, multiline = false, ...inputProps }: FormFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  const shared = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea {...(inputProps as ComponentProps<'textarea'>)} {...shared} />
      ) : (
        <Input {...inputProps} {...shared} />
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
