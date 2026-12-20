import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { SignupPage } from './SignupPage'

describe('SignupPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('composes the sign-up screen', () => {
    renderWithRouter(<SignupPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Github' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gmail' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/login')
  })

  it('never logs the password', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    renderWithRouter(<SignupPage />)

    await userEvent.type(screen.getByLabelText('Nome'), 'Ana')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@x.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))

    expect(info).toHaveBeenCalledOnce()
    expect(JSON.stringify(info.mock.calls)).not.toContain('segredo')
  })

  it('uses the WebP banner', () => {
    renderWithRouter(<SignupPage />)

    expect(screen.getByRole('img', { name: /logo Code Connect/ })).toHaveAttribute(
      'src',
      '/banner-cadastro.webp',
    )
  })
})
