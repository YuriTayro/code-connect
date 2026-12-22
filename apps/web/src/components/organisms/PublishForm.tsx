import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import type { NewPost } from '../../api/posts'
import { Button } from '../atoms/Button'
import { Heading } from '../atoms/Heading'
import { CloseIcon } from '../atoms/icons/CloseIcon'
import { DeleteIcon } from '../atoms/icons/DeleteIcon'
import { PublishIcon } from '../atoms/icons/PublishIcon'
import { UploadIcon } from '../atoms/icons/UploadIcon'
import { PostThumbnail } from '../atoms/PostThumbnail'
import { Tag } from '../atoms/Tag'
import { FormField } from '../molecules/FormField'

// Os mesmos limites da API.
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const MAX_TAGS = 5

function withTag(tags: string[], draft: string) {
  const tag = draft.trim()
  const repeated = tags.some((other) => other.toLowerCase() === tag.toLowerCase())
  return !tag || repeated || tags.length >= MAX_TAGS ? tags : [...tags, tag]
}

type PublishFormProps = {
  /** Texto para começar preenchido, como o rascunho de uma sessão que expirou. */
  initial?: Omit<NewPost, 'thumbnail'>
  onSubmit: (input: NewPost) => void
  onDiscard: () => void
  error?: string
  pending?: boolean
}

export function PublishForm({ initial, onSubmit, onDiscard, error, pending = false }: PublishFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [code, setCode] = useState(initial?.code ?? '')
  const [tags, setTags] = useState<string[]>(initial?.tags ?? [])
  const [draft, setDraft] = useState('')
  const [image, setImage] = useState<{ file: File; url: string }>()
  const [imageError, setImageError] = useState<string>()
  const [submitted, setSubmitted] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // Libera a pré-visualização ao trocar de imagem ou sair da tela.
  const url = image?.url
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url)
  }, [url])

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Escolher o mesmo arquivo de novo também dispara.
    event.target.value = ''
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return setImageError('Envie uma imagem PNG, JPG ou WebP.')
    if (file.size > MAX_IMAGE_SIZE) return setImageError('A imagem deve ter no máximo 2 MB.')
    setImageError(undefined)
    setImage({ file, url: URL.createObjectURL(file) })
  }

  function addTag(event: KeyboardEvent<HTMLInputElement>) {
    // Enter de um teclado em composição (acentos, IME) não confirma a tag.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    setTags(withTag(tags, draft))
    setDraft('')
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!title.trim() || !description.trim()) return
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      code: code.trim() ? code : undefined,
      tags: withTag(tags, draft),
      thumbnail: image?.file,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-8 rounded-lg bg-surface p-4 md:grid-cols-2 md:p-8">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="rounded-lg bg-field p-4">
          <PostThumbnail src={image?.url ?? null} alt="Pré-visualização" size="full" />
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          aria-label="Arquivo da imagem"
          onChange={chooseImage}
          className="hidden"
        />
        <Button variant="outline" icon={<UploadIcon />} onClick={() => fileInput.current?.click()}>
          Carregar imagem
        </Button>
        {imageError && (
          <p role="alert" className="text-sm text-danger">
            {imageError}
          </p>
        )}
        {image && (
          <p className="flex items-center gap-2 text-base break-all text-muted">
            {image.file.name}
            <Button variant="ghost" aria-label="Remover imagem" onClick={() => setImage(undefined)}>
              <CloseIcon />
            </Button>
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Heading>Novo projeto</Heading>
        <FormField
          label="Nome do projeto"
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          error={submitted && !title.trim() ? 'Dê um nome ao projeto.' : undefined}
        />
        <FormField
          label="Descrição"
          multiline
          value={description}
          maxLength={2000}
          onChange={(event) => setDescription(event.target.value)}
          error={submitted && !description.trim() ? 'Escreva uma descrição.' : undefined}
        />
        <FormField
          label="Código (opcional)"
          multiline
          value={code}
          maxLength={20000}
          spellCheck={false}
          onChange={(event) => setCode(event.target.value)}
        />
        <FormField
          label="Tags"
          value={draft}
          maxLength={30}
          enterKeyHint="done"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={addTag}
        />
        <p className="text-sm text-muted">Pressione Enter para adicionar, até {MAX_TAGS} tags.</p>
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li key={tag} className="min-w-0">
                <Tag onRemove={() => setTags(tags.filter((other) => other !== tag))}>{tag}</Tag>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {/* Lado a lado enquanto os dois textos couberem; senão, um por linha. */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1">
            <Button variant="outline" icon={<DeleteIcon />} onClick={onDiscard}>
              Descartar
            </Button>
          </div>
          <div className="flex-1">
            <Button type="submit" icon={<PublishIcon />} disabled={pending}>
              Publicar
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
