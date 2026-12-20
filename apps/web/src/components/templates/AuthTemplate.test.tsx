import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthTemplate } from './AuthTemplate'

describe('AuthTemplate', () => {
  it('renders the banner, headings, form and footer', () => {
    render(
      <AuthTemplate
        bannerSrc="/banner.png"
        bannerSize={{ width: 407, height: 636 }}
        bannerAlt="Banner"
        title="Cadastro"
        subtitle="Olá!"
        footer={<p>rodapé</p>}
      >
        <p>formulário</p>
      </AuthTemplate>,
    )

    const banner = screen.getByRole('img', { name: 'Banner' })
    expect(banner).toHaveAttribute('src', '/banner.png')
    expect(banner).toHaveAttribute('width', '407')
    expect(banner).toHaveAttribute('height', '636')
    expect(banner).toHaveAttribute('fetchpriority', 'high')
    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByText('Olá!')).toBeInTheDocument()
    expect(screen.getByText('formulário')).toBeInTheDocument()
    expect(screen.getByText('rodapé')).toBeInTheDocument()
  })

  it('offers a banner per screen size', () => {
    const { container } = render(
      <AuthTemplate
        bannerSrc="/banner.png"
        bannerSize={{ width: 407, height: 636 }}
        bannerSources={[
          { media: '(max-width: 767px)', srcSet: '/banner-mobile.png', width: 296, height: 360 },
        ]}
        bannerAlt="Banner"
        title="Cadastro"
        subtitle="Olá!"
      >
        <p>formulário</p>
      </AuthTemplate>,
    )

    const source = container.querySelector('picture source')
    expect(source).toHaveAttribute('media', '(max-width: 767px)')
    expect(source).toHaveAttribute('srcset', '/banner-mobile.png')
    expect(source).toHaveAttribute('width', '296')
    expect(source).toHaveAttribute('height', '360')
    expect(screen.getByRole('img', { name: 'Banner' })).toHaveAttribute('src', '/banner.png')
  })
})
