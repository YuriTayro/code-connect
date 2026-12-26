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
  return (
    <div className="flex items-start gap-3 text-muted">
      <button
        type="button"
        onClick={onLike}
        // O número visível faz parte do nome (WCAG 2.5.3).
        aria-label={`Curtir ${likesCount}`}
        aria-pressed={liked}
        className={`${action} ${liked ? 'text-primary' : ''}`}
      >
        <CodeIcon />
        <span>{likesCount}</span>
      </button>
      <button type="button" onClick={onShare} aria-label="Compartilhar" className={action}>
        <ShareIcon />
      </button>
      <Link to={commentsHref} aria-label={`Comentários ${commentsCount}`} className={action}>
        <ChatIcon />
        <span>{commentsCount}</span>
      </Link>
    </div>
  )
}
