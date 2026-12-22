import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostThumbnail } from './PostThumbnail'

const placeholder = () => screen.getByRole('img', { name: 'Capa de X (sem imagem)' })

describe('PostThumbnail', () => {
  it('shows a placeholder without a thumbnail', () => {
    render(<PostThumbnail src={null} alt="Capa de X" />)

    expect(placeholder()).toHaveTextContent('Sem imagem')
  })

  it('falls back to the placeholder when the image fails', () => {
    render(<PostThumbnail src="/api/posts/1/thumbnail" alt="Capa de X" />)

    fireEvent.error(screen.getByRole('img', { name: 'Capa de X' }))

    expect(placeholder()).toBeInTheDocument()
  })

  it('tries again when the source changes', () => {
    const { rerender } = render(<PostThumbnail src="/a.png" alt="Capa de X" />)
    fireEvent.error(screen.getByRole('img', { name: 'Capa de X' }))

    rerender(<PostThumbnail src="/b.png" alt="Capa de X" />)

    expect(screen.getByRole('img', { name: 'Capa de X' })).toHaveAttribute('src', '/b.png')
  })
})
