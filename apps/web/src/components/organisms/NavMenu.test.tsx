import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../../test/renderWithRouter'
import { NavMenu } from './NavMenu'

describe('NavMenu', () => {
  it('offers login to a visitor, and sends "Publicar" there', () => {
    renderWithRouter(<NavMenu isLoggedIn={false} onLogout={() => {}} />)

    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Publicar' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('lets a logged-in user publish and leave', async () => {
    const onLogout = vi.fn()
    renderWithRouter(<NavMenu isLoggedIn onLogout={onLogout} />)

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))

    expect(onLogout).toHaveBeenCalledOnce()
    expect(screen.getByRole('link', { name: 'Publicar' })).toHaveAttribute('href', '/publicar')
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
  })

  it('shows the pages that do not exist yet as disabled', () => {
    renderWithRouter(<NavMenu isLoggedIn={false} onLogout={() => {}} />)

    for (const name of ['Perfil', 'Sobre nós']) {
      expect(screen.queryByRole('link', { name })).not.toBeInTheDocument()
      expect(screen.getByText(name).closest('[aria-disabled]')).toHaveAttribute('aria-disabled', 'true')
    }
    expect(screen.getByRole('link', { name: 'Feed' })).toHaveAttribute('href', '/')
  })
})
