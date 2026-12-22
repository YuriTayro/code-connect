import { useId } from 'react'
import { Link } from 'react-router'
import { ChatIcon } from '../atoms/icons/ChatIcon'
import { CodeIcon } from '../atoms/icons/CodeIcon'
import { ShareIcon } from '../atoms/icons/ShareIcon'

type PostActionsProps = {
  likesCount: number
  commentsCount: number
  liked: boolean
  onLike: () => void
  onShare: () => void
  commentsHref: string
}

const action =
  'flex min-w-8 cursor-pointer flex-col items-center rounded px-1 text-base hover:text-ink focus-visible:outline-2 focus-visible:outline-primary'

export function PostActions({ likesCount, commentsCount, liked, onLike, onShare, commentsHref }: PostActionsProps) {
  const likesId = useId()
  const commentsId = useId()

  return (
    <div className="flex items-start gap-3 text-muted">
      <button
        type="button"
        onClick={onLike}
        aria-label="Curtir"
        aria-pressed={liked}
        aria-describedby={likesId}
        className={`${action} ${liked ? 'text-primary' : ''}`}
      >
        <CodeIcon />
        <span id={likesId}>{likesCount}</span>
      </button>
      <button type="button" onClick={onShare} aria-label="Compartilhar" className={action}>
        <ShareIcon />
      </button>
      <Link to={commentsHref} aria-label="Comentários" aria-describedby={commentsId} className={action}>
        <ChatIcon />
        <span id={commentsId}>{commentsCount}</span>
      </Link>
    </div>
  )
}
