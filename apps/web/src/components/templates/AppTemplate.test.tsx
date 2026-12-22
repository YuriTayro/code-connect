import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithRouter } from '../../test/renderWithRouter'
import { AppTemplate } from './AppTemplate'

describe('AppTemplate', () => {
  it('puts the page next to the menu', () => {
    renderWithRouter(
      <AppTemplate isLoggedIn={false} onLogout={() => {}}>
        <p>conteúdo</p>
      </AppTemplate>,
    )

    expect(screen.getByRole('main')).toHaveTextContent('conteúdo')
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
  })
})
