import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { clearToken, getToken, saveToken } from '../api/session'
import { AppLayout } from './AppLayout'

describe('AppLayout', () => {
  afterEach(clearToken)

  it('logs out without leaving the page', async () => {
    saveToken('jwt', true)
    render(
      <MemoryRouter initialEntries={['/posts/1']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/posts/:id" element={<p>o post</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))

    expect(getToken()).toBeNull()
    expect(screen.getByText('o post')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument()
  })
})
