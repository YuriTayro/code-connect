import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { LoginPage } from './LoginPage'

describe('LoginPage', () => {
  it('composes the login screen', () => {
    renderWithRouter(<LoginPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Github' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gmail' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crie seu cadastro!' })).toHaveAttribute(
      'href',
      '/cadastro',
    )
  })

  it('uses the WebP banner', () => {
    renderWithRouter(<LoginPage />)

    expect(screen.getByRole('img', { name: /logo Code Connect/ })).toHaveAttribute(
      'src',
      '/banner-login.webp',
    )
  })
})
