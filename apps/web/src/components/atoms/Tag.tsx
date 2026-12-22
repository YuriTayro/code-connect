import { CloseIcon } from './icons/CloseIcon'

type TagProps = {
  children: string
  selected?: boolean
  onClick?: () => void
  onRemove?: () => void
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export function Tag({ children, selected = false, onClick, onRemove }: TagProps) {
  const style = `inline-flex items-center gap-2 rounded px-2 py-1 text-base break-all text-surface ${selected ? 'bg-field' : 'bg-ink-soft'}`

  if (onRemove) {
    return (
      <span className={style}>
        {children}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover ${children}`}
          className={`inline-flex size-6 cursor-pointer items-center justify-center rounded ${focus}`}
        >
          <CloseIcon />
        </button>
      </span>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`cursor-pointer hover:brightness-90 ${style} ${focus}`}>
        {children}
      </button>
    )
  }
  return <span className={style}>{children}</span>
}
