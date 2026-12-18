import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithRouter } from '../../test/renderWithRouter'
import { TextLink } from './TextLink'

describe('TextLink', () => {
  it('links to the given route', () => {
    renderWithRouter(<TextLink to="/cadastro">Cadastro</TextLink>)

    expect(screen.getByRole('link', { name: 'Cadastro' })).toHaveAttribute('href', '/cadastro')
  })
})
