import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { aPost } from '../../test/post'
import { renderWithRouter } from '../../test/renderWithRouter'
import { PostCard } from './PostCard'

const noop = () => {}

describe('PostCard', () => {
  it('summarizes the post and links to it', () => {
    renderWithRouter(<PostCard post={aPost()} onLike={noop} onShare={noop} />)

    expect(screen.getByRole('link', { name: 'Formulário acessível' })).toHaveAttribute('href', '/posts/1')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Formulário acessível')
    expect(screen.getByText('Um formulário de login.')).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('@ana.souza')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Capa de Formulário acessível (sem imagem)' })).toBeInTheDocument()
  })

  it('heads the post page in full size', () => {
    renderWithRouter(
      <PostCard post={aPost({ thumbnailUrl: '/posts/1/thumbnail' })} size="full" onLike={noop} onShare={noop} />,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Formulário acessível' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Formulário acessível' })).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Capa de Formulário acessível' })).toHaveAttribute(
      'src',
      '/api/posts/1/thumbnail',
    )
  })
})
