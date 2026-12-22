import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../../test/renderWithRouter'
import { PostActions } from './PostActions'

describe('PostActions', () => {
  it('shows the counts and handles like and share', async () => {
    const onLike = vi.fn()
    const onShare = vi.fn()
    renderWithRouter(
      <PostActions likesCount={3} commentsCount={2} liked onLike={onLike} onShare={onShare} commentsHref="/posts/1" />,
    )

    const like = screen.getByRole('button', { name: 'Curtir' })
    expect(like).toHaveAttribute('aria-pressed', 'true')
    expect(like).toHaveAccessibleDescription('3')
    await userEvent.click(like)
    await userEvent.click(screen.getByRole('button', { name: 'Compartilhar' }))

    expect(onLike).toHaveBeenCalledOnce()
    expect(onShare).toHaveBeenCalledOnce()
    const comments = screen.getByRole('link', { name: 'Comentários' })
    expect(comments).toHaveAttribute('href', '/posts/1')
    expect(comments).toHaveAccessibleDescription('2')
  })
})
