import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CommentForm } from './CommentForm'

const field = () => screen.getByRole('textbox', { name: 'Comentar' })
const send = () => userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

describe('CommentForm', () => {
  it('sends the trimmed text and clears the field', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true)
    render(<CommentForm label="Comentar" onSubmit={onSubmit} />)

    await userEvent.type(field(), '  oi  ')
    await send()

    expect(onSubmit).toHaveBeenCalledWith('oi')
    expect(field()).toHaveValue('')
  })

  it('does not send a blank comment', async () => {
    const onSubmit = vi.fn()
    render(<CommentForm label="Comentar" onSubmit={onSubmit} />)

    await userEvent.type(field(), '   ')
    await send()

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva um comentário.')
  })

  it('keeps the text when sending fails', async () => {
    render(<CommentForm label="Comentar" onSubmit={vi.fn().mockResolvedValue(false)} />)

    await userEvent.type(field(), 'oi')
    await send()

    expect(field()).toHaveValue('oi')
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível enviar. Tente novamente.')
  })
})
