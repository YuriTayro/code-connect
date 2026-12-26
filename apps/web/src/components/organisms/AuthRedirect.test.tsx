import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithRouter } from '../../test/renderWithRouter'
import { AuthRedirect } from './AuthRedirect'

describe('AuthRedirect', () => {
  it('shows the prompt and links to the other auth page', () => {
    renderWithRouter(
      <AuthRedirect prompt="Já tem conta?" linkLabel="Faça seu login!" to="/login" />,
    )

    expect(screen.getByText('Já tem conta?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/login')
  })

  it('keeps the prompt and the link in the inline layout', () => {
    renderWithRouter(
      <AuthRedirect layout="inline" prompt="Já tem conta?" linkLabel="Faça seu login!" to="/login" />,
    )

    expect(screen.getByText('Já tem conta?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/login')
  })
})
