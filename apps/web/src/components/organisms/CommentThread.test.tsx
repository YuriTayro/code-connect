import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Comment } from '../../api/posts'
import { CommentThread } from './CommentThread'

const comment = (id: string, body: string, replies: Comment[] = []): Comment => ({
  id,
  body,
  createdAt: '2026-12-22T00:00:00.000Z',
  author: { name: 'Márcia', handle: 'marcia' },
  replies,
})
const comments = [comment('1', 'primeiro', [comment('2', '<img onerror=x>')]), comment('3', 'sem resposta')]

describe('CommentThread', () => {
  it('shows and hides the replies, as plain text', async () => {
    const { container } = render(<CommentThread comments={comments} canReply={false} onReply={vi.fn()} />)
    expect(screen.queryByText('<img onerror=x>')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ver respostas' }))
    expect(screen.getByText('<img onerror=x>')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar respostas' }))
    expect(screen.queryByText('<img onerror=x>')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Responder' })).not.toBeInTheDocument()
  })

  it('replies to the top comment and opens its replies', async () => {
    const onReply = vi.fn().mockResolvedValue(true)
    render(<CommentThread comments={comments} canReply onReply={onReply} />)

    await userEvent.click(screen.getAllByRole('button', { name: 'Responder' })[0])
    await userEvent.type(screen.getByRole('textbox', { name: 'Responder @marcia' }), 'oi')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(onReply).toHaveBeenCalledWith('1', 'oi')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar respostas' })).toBeInTheDocument()
  })
})
