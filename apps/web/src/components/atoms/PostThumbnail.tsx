import { useState } from 'react'
import { CodeIcon } from './icons/CodeIcon'

const sizes = {
  card: 'h-48',
  full: 'h-48 md:h-80',
}

type PostThumbnailProps = {
  src: string | null
  alt: string
  size?: keyof typeof sizes
}

export function PostThumbnail({ src, alt, size = 'card' }: PostThumbnailProps) {
  // Guarda qual endereço falhou: outro `src` ganha uma nova tentativa.
  const [failed, setFailed] = useState<string>()
  const box = `w-full rounded-lg shadow-xl ${sizes[size]}`

  if (!src || failed === src) {
    return (
      <div
        role="img"
        aria-label={`${alt} (sem imagem)`}
        className={`flex flex-col items-center justify-center gap-2 bg-surface text-muted ${box}`}
      >
        <CodeIcon />
        <span className="text-base">Sem imagem</span>
      </div>
    )
  }
  return <img src={src} alt={alt} onError={() => setFailed(src)} className={`object-cover object-top ${box}`} />
}
