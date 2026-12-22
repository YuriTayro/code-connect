import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PublishForm } from './PublishForm'

const png = () => new File(['x'], 'capa.png', { type: 'image/png' })
const field = (name: string) => screen.getByRole('textbox', { name })
const publish = () => userEvent.click(screen.getByRole('button', { name: 'Publicar' }))

async function fill() {
  await userEvent.type(field('Nome do projeto'), 'Meu projeto')
  await userEvent.type(field('Descrição'), 'Um resumo')
}

describe('PublishForm', () => {
  const onSubmit = vi.fn()
  const onDiscard = vi.fn()
  const renderForm = (props: { error?: string; pending?: boolean } = {}) =>
    render(<PublishForm onSubmit={onSubmit} onDiscard={onDiscard} {...props} />)

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:capa')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => vi.resetAllMocks())

  it('sends what was typed', async () => {
    renderForm()

    await fill()
    await userEvent.type(field('Código (opcional)'), 'const a = 1')
    await userEvent.type(field('Tags'), 'React{Enter}')
    await publish()

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Meu projeto',
      description: 'Um resumo',
      code: 'const a = 1',
      tags: ['React'],
      thumbnail: undefined,
    })
  })

  it('does not send without a title and a description', async () => {
    renderForm()

    await userEvent.type(field('Nome do projeto'), '   ')
    await publish()

    expect(onSubmit).not.toHaveBeenCalled()
    expect(field('Nome do projeto')).toHaveAccessibleDescription('Dê um nome ao projeto.')
    expect(field('Descrição')).toHaveAccessibleDescription('Escreva uma descrição.')
  })

  it('turns Enter into a tag, ignoring repeats and a sixth one', async () => {
    renderForm()

    await userEvent.type(field('Tags'), 'a{Enter}b{Enter}A{Enter}c{Enter}d{Enter}e{Enter}f{Enter}')

    expect(screen.getAllByRole('button', { name: /^Remover/ }).map((b) => b.getAttribute('aria-label'))).toEqual(
      ['a', 'b', 'c', 'd', 'e'].map((tag) => `Remover ${tag}`),
    )
    expect(field('Tags')).toHaveValue('')
    expect(onSubmit).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Remover b' }))
    expect(screen.queryByRole('button', { name: 'Remover b' })).not.toBeInTheDocument()
  })

  it('keeps a tag typed but not confirmed with Enter', async () => {
    renderForm()

    await fill()
    await userEvent.type(field('Tags'), 'React')
    await publish()

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ tags: ['React'] }))
  })

  it('previews the chosen image and lets it go', async () => {
    renderForm()
    const file = png()

    await userEvent.upload(screen.getByLabelText('Arquivo da imagem'), file)

    expect(screen.getByRole('img', { name: 'Pré-visualização' })).toHaveAttribute('src', 'blob:capa')
    expect(screen.getByText('capa.png')).toBeInTheDocument()
    await fill()
    await publish()
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ thumbnail: file }))

    await userEvent.click(screen.getByRole('button', { name: 'Remover imagem' }))

    expect(screen.queryByText('capa.png')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Pré-visualização (sem imagem)' })).toBeInTheDocument()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:capa')
  })

  it.each([
    ['another type', new File(['x'], 'a.gif', { type: 'image/gif' }), 'Envie uma imagem PNG, JPG ou WebP.'],
    [
      'more than 2 MiB',
      new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'a.png', { type: 'image/png' }),
      'A imagem deve ter no máximo 2 MB.',
    ],
  ])('refuses a file of %s', async (_, file, message) => {
    renderForm()

    await userEvent.setup({ applyAccept: false }).upload(screen.getByLabelText('Arquivo da imagem'), file)

    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByText(file.name)).not.toBeInTheDocument()
  })

  it('discards', async () => {
    renderForm()

    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))

    expect(onDiscard).toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the error and blocks a second send while pending', () => {
    renderForm({ error: 'Falhou.', pending: true })

    expect(screen.getByRole('alert')).toHaveTextContent('Falhou.')
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeDisabled()
  })
})
