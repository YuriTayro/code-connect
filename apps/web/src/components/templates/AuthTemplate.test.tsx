import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthTemplate } from './AuthTemplate'

describe('AuthTemplate', () => {
  it('renders the banner, headings, form and footer', () => {
    render(
      <AuthTemplate
        bannerSrc="/banner.png"
        bannerAlt="Banner"
        title="Cadastro"
        subtitle="Olá!"
        footer={<p>rodapé</p>}
      >
        <p>formulário</p>
      </AuthTemplate>,
    )

    expect(screen.getByRole('img', { name: 'Banner' })).toHaveAttribute('src', '/banner.png')
    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByText('Olá!')).toBeInTheDocument()
    expect(screen.getByText('formulário')).toBeInTheDocument()
    expect(screen.getByText('rodapé')).toBeInTheDocument()
  })
})
